import express, { type Request, type Response, type NextFunction } from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import scoresRouter from './routes/score.routes.js'
import gameConfigRouter from './routes/game-config.routes.js'
import { successResponse, errorResponse } from './response.js'
import { db, DataSourceUnavailableError } from './db.js'

// Access control (OIDC login + email whitelist) is enforced at the Envoy
// Gateway SecurityPolicy attached by the P2S operator. Application code
// does not handle authentication — if you need the logged-in user, read
// the X-Goalfy-User-Email / X-Goalfy-User-Id request headers.

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const app = express()

app.use(cors())
app.use(express.json())

app.use('/api/scores', scoresRouter)
app.use('/api/game-config', gameConfigRouter)

// Deep health check — used by the K8s readiness probe to gate publish-slot traffic switching.
// When a data source exists, it must actually query through the pool (SELECT 1) to count as ready: this only
// verifies "connection pool warmed up + database reachable", not a specific business table (a wrong table name
// should not keep the whole app perpetually Not Ready). If the DB is not ready yet → 503, so at publish time the
// slot only switches traffic once the new pod can serve data queries, eliminating the few seconds of 503 where
// "the port is up but the DB is cold". When db is null (an app with no dataset / no database) it returns 200
// directly. Liveness still uses a shallow probe on "/", independent of the DB.
app.get('/api/health', async (_req, res) => {
  if (db) {
    try {
      await db.query('SELECT 1')
    } catch (err) {
      console.error('health check DB probe failed:', err)
      res.status(503).json(errorResponse('Data source not ready'))
      return
    }
  }
  res.json(successResponse({ status: 'ok', timestamp: new Date().toISOString() }))
})

if (process.env.NODE_ENV === 'production') {
  const staticPath = path.join(__dirname, '../../static')
  app.use(express.static(staticPath))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(staticPath, 'index.html'))
  })
}

// Global error fallback (must take 4 params and be placed last) — even if a route forgets try-catch and an async
// throw is forwarded via next(err), this returns a uniform 500 JSON, preventing a hung request that makes the
// client see HTTP_CODE:000 and mistake it for "a curl problem".
// Express 4 does not auto-catch an async route's rejected promise; routes must try-catch → next(err) or return errorResponse.
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled route error:', err)
  if (res.headersSent) return  // once the response has started, we can't res.json again
  // Data source unavailable (the underlying table/schema does not exist, commonly a wrong table name / uncreated table / unbound dataset) → 503 + a friendly hint,
  // instead of throwing a raw SQL error (containing internal schema names) at the frontend as a 500.
  if (err instanceof DataSourceUnavailableError) {
    res.status(503).json(errorResponse(err.message))
    return
  }
  res.status(500).json(errorResponse(err?.message ?? 'Server error'))
})
