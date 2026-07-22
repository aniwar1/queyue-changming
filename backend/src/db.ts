import 'dotenv/config'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)

// Database interface - shared by PG and MySQL (SQLite is no longer supported)
export interface Database {
  query<T = any>(sql: string, params?: any[]): Promise<T[]>
  execute(sql: string, params?: any[]): Promise<{ insertId?: number; affectedRows?: number }>
  close(): Promise<void>
}

// Data source unavailable: the underlying table / schema does not exist. Common when the universal dataset
// has no table yet, the table name is wrong, or the dataset is not bound to this app.
// At the query/execute layer we downgrade such low-level errors to this, to avoid leaking a raw SQL error
// (containing internal schema names) to the frontend. The global error handler in app.ts maps it to HTTP 503.
export class DataSourceUnavailableError extends Error {
  readonly code = 'DATA_SOURCE_UNAVAILABLE'
  readonly httpStatus = 503
  // Keep the original low-level error for log troubleshooting (not returned to the frontend)
  readonly originalError?: unknown
  constructor(originalError?: unknown) {
    super(
      'Data source temporarily unavailable: the table for this universal dataset does not exist (the table name may be wrong, the table may not be created yet, or the dataset may not be bound to this app). ' +
      'Verify the dataset_id / table name (check with uds-cli tables), or create the table in the dataset and retry.'
    )
    this.name = 'DataSourceUnavailableError'
    this.originalError = originalError
  }
}

// Detect "table / schema does not exist" low-level errors and downgrade them; return other errors as-is.
//   PG:    42P01 undefined_table, 3F000 invalid_schema_name
//   MySQL: 1146 ER_NO_SUCH_TABLE, 1049 ER_BAD_DB_ERROR
function toDataSourceError(err: any): unknown {
  const pgCode = err?.code
  const myErrno = err?.errno
  if (
    pgCode === '42P01' || pgCode === '3F000' ||
    myErrno === 1146 || myErrno === 1049 ||
    err?.code === 'ER_NO_SUCH_TABLE' || err?.code === 'ER_BAD_DB_ERROR'
  ) {
    return new DataSourceUnavailableError(err)
  }
  return err
}

// PostgreSQL implementation: universal datasets go through this one (the template default)
class PGDatabase implements Database {
  private pool: any

  constructor(connectionString: string) {
    const { Pool } = require('pg')
    // Resilience config (important!): prevent a stuck PG query from exhausting connections → new requests hang → curl HTTP_CODE:000
    //   - statement_timeout: PG server aborts a single query after 10s, returning an error instead of hanging forever
    //   - connectionTimeoutMillis: acquiring a connection from the pool errors after 5s (default is wait forever)
    //   - idleTimeoutMillis: idle connections are released after 10s, to avoid stale connections from expired tokens / server resets
    //   - max: pool cap 10 (the default; written explicitly for easier troubleshooting)
    this.pool = new Pool({
      connectionString,
      statement_timeout: 10_000,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      max: 10,
    })
    // pool's own error (idle client disconnects, etc.) must not be treated as an unhandled error that exits the process
    this.pool.on('error', (err: Error) => {
      console.error('PG pool error (idle client disconnected etc):', err.message)
    })
    console.log('PG database connected (via DATASETS_DATABASE_URL / DATABASE_URL)')
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    try {
      const result = await this.pool.query(sql, params)
      return result.rows as T[]
    } catch (err) {
      throw toDataSourceError(err)
    }
  }

  async execute(sql: string, params: any[] = []): Promise<{ insertId?: number; affectedRows?: number }> {
    // PG has no MySQL-style insertId; to get an auto-increment id, use INSERT ... RETURNING id together with query()
    try {
      const result = await this.pool.query(sql, params)
      return { affectedRows: result.rowCount ?? 0 }
    } catch (err) {
      throw toDataSourceError(err)
    }
  }

  async close(): Promise<void> {
    await this.pool.end()
  }
}

// Parse a Go-style / standard MySQL DSN (compatible with the legacy enable_database injection)
function parseMysqlDSN(dsn: string): { host: string; port: number; user: string; password: string; database: string } {
  if (dsn.startsWith('mysql://')) {
    const url = new URL(dsn)
    return {
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      user: url.username,
      password: url.password,
      database: url.pathname.slice(1)
    }
  }
  const goMatch = dsn.match(/^([^:]+):([^@]+)@tcp\(([^:]+):(\d+)\)(?:\/(.+))?$/)
  if (goMatch) {
    return {
      user: goMatch[1],
      password: goMatch[2],
      host: goMatch[3],
      port: parseInt(goMatch[4]),
      database: goMatch[5] || ''
    }
  }
  throw new Error(`Invalid MySQL DATABASE_URL format: ${dsn}`)
}

// MySQL implementation: retained for compatibility with legacy apps (the enable_database=true case that injects MySQL)
class MySQLDatabase implements Database {
  private pool: any

  constructor(connectionString: string) {
    const mysql = require('mysql2/promise')
    const config = parseMysqlDSN(connectionString)
    const database = process.env.DATABASE_NAME || config.database
    if (!database) {
      throw new Error('Database name is required. Set DATABASE_NAME env or include in DATABASE_URL')
    }
    this.pool = mysql.createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    })
    console.log(`MySQL connected to ${config.host}:${config.port}/${database}`)
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    try {
      const [rows] = await this.pool.execute(sql, params)
      return rows as T[]
    } catch (err) {
      throw toDataSourceError(err)
    }
  }

  async execute(sql: string, params: any[] = []): Promise<{ insertId?: number; affectedRows?: number }> {
    try {
      const [result] = await this.pool.execute(sql, params)
      return { insertId: result.insertId, affectedRows: result.affectedRows }
    } catch (err) {
      throw toDataSourceError(err)
    }
  }

  async close(): Promise<void> {
    await this.pool.end()
  }
}

// Select the database from environment variables; return null when none are set (allows pure-static / dataset-less apps)
//
// ⚠️ All bound universal datasets are read through [this single] DATASETS_DATABASE_URL connection;
//    in SQL, reference them with the fully-qualified name from tableOf(dataset_id, table) (see datasets.ts); a single dataset can also use a bare table name.
//    The platform only injects DATASETS_DATABASE_URL — do not invent other "separate DB" env vars, and do not open a second Pool;
//    all datasets sit behind the same PG proxy, and one connection reads them all.
function createDatabase(): Database | null {
  // Preferred: the universal-dataset proxy connection (PG)
  const datasetsUrl = process.env.DATASETS_DATABASE_URL
  if (datasetsUrl) {
    return new PGDatabase(datasetsUrl)
  }

  // Fallback: compatible with the legacy enable_database mode
  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) {
    console.log('No DATABASE_URL / DATASETS_DATABASE_URL set; database disabled (db = null).')
    return null
  }
  if (dbUrl.startsWith('postgresql://') || dbUrl.startsWith('postgres://')) {
    return new PGDatabase(dbUrl)
  }
  if (dbUrl.startsWith('mysql://') || dbUrl.includes('@tcp(')) {
    return new MySQLDatabase(dbUrl)
  }
  console.warn(`Unsupported DATABASE_URL scheme: ${dbUrl}`)
  return null
}

// Export a singleton, which may be null: callers must null-check
export const db: Database | null = createDatabase()
