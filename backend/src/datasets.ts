// Universal-dataset helper: parses each universal dataset's schema / tables from the DATASETS_MANIFEST env var.
//
// Use tableOf(dataset_id, table_name) to get the fully-qualified table name before writing SQL; dataset_id is the
// universal dataset's **string uid** (e.g. "2ncrjfulonrx", not a number). You can also use a bare table name — the
// platform already points the connection's search_path to your dataset schema (uds_{dataset_id}), so for a single
// dataset `FROM bloggers` reads it directly; but **when JOINing across multiple datasets, prefer qualifying with
// tableOf** to avoid name-collision ambiguity.
//
// Do not hardcode the real schema name (e.g. "uds_2ncrjfulonrx") — schema names may differ per environment; tableOf resolves them automatically.
// To see a dataset's tables: the structure is injected via the manifest; read it with listTables(dataset_id) / columnsOf(dataset_id, table).

export interface DatasetColumn {
  name: string
  type: string
  nullable?: boolean
  comment?: string
}

export interface DatasetTable {
  name: string
  comment?: string
  // The universal-dataset manifest may carry only table names (columns empty); when you need the column structure, query the table directly (SELECT * ... LIMIT 0 / information_schema).
  columns?: DatasetColumn[]
}

export interface DatasetEntry {
  // Universal dataset uid (the string reference key, e.g. "2ncrjfulonrx").
  dataset_uid: string
  // PG schema name, of the form uds_{dataset_uid}.
  schema: string
  // The dataset's tables.
  tables: DatasetTable[]
}

// Tolerate two manifest shapes: tables as ["name", ...] (names only, the current default) or [{name, columns...}, ...].
function normTables(raw: unknown): DatasetTable[] {
  if (!Array.isArray(raw)) return []
  return raw.map((t) => (typeof t === 'string' ? { name: t } : (t as DatasetTable)))
}

function loadManifest(): DatasetEntry[] {
  const raw = process.env.DATASETS_MANIFEST ?? '[]'
  try {
    const arr = JSON.parse(raw) as Array<Record<string, unknown>>
    return arr
      .map((d) => {
        const uid = String(d.dataset_uid ?? d.dataset_id ?? '')
        return {
          dataset_uid: uid,
          schema: String(d.schema ?? (uid ? `uds_${uid}` : '')),
          tables: normTables(d.tables),
        }
      })
      .filter((d) => d.dataset_uid && d.schema)
  } catch {
    console.warn('DATASETS_MANIFEST is not valid JSON; treating as empty.')
    return []
  }
}

const manifest = loadManifest()

// Universal datasets indexed by uid.
const byUid: Record<string, DatasetEntry> = {}
for (const d of manifest) byUid[d.dataset_uid] = d

// Bound-dataset index (by dataset_uid). To enumerate all datasets use listDatasets().
export const datasets: Record<string, DatasetEntry> = byUid

function uidList(): string {
  return Object.keys(byUid).join(', ') || '(none)'
}

// Unified resolution: shared by tableOf / listTables / columnsOf to keep error messages consistent.
function resolveDataset(datasetId: string): DatasetEntry {
  const ds = byUid[String(datasetId)]
  if (ds) return ds
  throw new Error(
    `Universal dataset "${datasetId}" is not bound to this app (DATASETS_MANIFEST has no such dataset_id). ` +
    `Currently bound: ${uidList()}. Check the datasets bound to the app, or confirm the dataset_id is correct (it is a string uid, not a number).`
  )
}

// Get the fully-qualified table name: "uds_2ncrjfulonrx"."bloggers". Use the universal dataset's string uid for dataset_id.
export function tableOf(datasetId: string, table: string): string {
  return `"${resolveDataset(datasetId).schema}"."${table}"`
}

// List a dataset's table names. Throws when not bound (does not silently return empty), to avoid an "empty table name" masking a binding problem.
export function listTables(datasetId: string): string[] {
  return resolveDataset(datasetId).tables.map((t) => t.name)
}

// List a table's column structure. The universal-dataset manifest may carry only table names (columns empty) — in that case it returns [];
// when you need columns, query the table directly (e.g. information_schema.columns). Throws and lists available tables when the table name does not exist.
export function columnsOf(datasetId: string, table: string): DatasetColumn[] {
  const ds = resolveDataset(datasetId)
  const t = ds.tables.find((t) => t.name === table)
  if (!t) {
    throw new Error(
      `Dataset "${ds.dataset_uid}" has no table "${table}". Available tables: ${ds.tables.map((t) => t.name).join(', ') || '(none)'}.`
    )
  }
  return t.columns ?? []
}

// List all bound universal datasets (deduplicated by schema).
export function listDatasets(): DatasetEntry[] {
  const seen = new Set<string>()
  const out: DatasetEntry[] = []
  for (const d of manifest) {
    if (seen.has(d.schema)) continue
    seen.add(d.schema)
    out.push(d)
  }
  return out
}
