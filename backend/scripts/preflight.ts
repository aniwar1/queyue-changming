/**
 * Entry point: pre-deploy self-check (preflight).
 *
 * Purpose: before publishing, start the backend locally, automatically walk every endpoint you wrote and
 *   call it, check whether endpoints work and return data, whether repeated calls leak memory, and that the
 *   frontend builds. It produces a "ready to ship?" verdict; it does NOT replace real tests, does NOT judge
 *   semantic data correctness, and does NOT judge visuals (machines can't tell pretty from ugly).
 * Constraint: advisory, non-blocking — run `npm run preflight` before deploy and read the verdict. Read-only
 *   probing; only GET endpoints are called by default.
 *
 * What it does:
 *   1. import the backend app (without listening) → app.listen(0) on a random port;
 *   2. enumerate registered routes from app._router and call each GET (param routes are skipped by default,
 *      add concrete paths via preflight.fixtures.json);
 *   3. assert: HTTP non-5xx, JSON parseable, unified response code===0, and list endpoints actually return
 *      data (catches "the endpoint returns nothing");
 *   4. memory-leak weak signal: hit each callable GET N times (default 30) sampling RSS; sustained growth past
 *      the threshold → flagged as "suspected leak" (smoke-level, not precise localization);
 *   5. frontend: `npm run build` must pass (visuals not judged).
 *
 * Exit code: any hard failure (endpoint 5xx / frontend build failure / server won't start) → 1; warnings only
 *   (empty data / suspected leak / business code != 0) → 0.
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { spawnSync } from 'node:child_process'
import { app } from '../src/app.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROBE_REPEAT = Number(process.env.PREFLIGHT_REPEAT || 30)
// The platform only injects DATASETS_DATABASE_URL (DATABASE_URL is a legacy fallback); with neither set the
// backend's db is null and data endpoints error. In that case downgrade 5xx to a warning and hint to run
// uds-cli connect into backend/.env first, to avoid false alarms.
const DB_CONFIGURED = !!(process.env.DATASETS_DATABASE_URL || process.env.DATABASE_URL)

type RouteInfo = { method: string; path: string }
type ProbeResult = {
  path: string
  status: number
  ok: boolean
  level: 'pass' | 'warn' | 'fail'
  notes: string[]
}

const hardFails: string[] = []
const warnings: string[] = []

// Recover a mounted router layer's prefix from its regexp, e.g. /^\/api\/todos\/?(?=\/|$)/i → /api/todos
function prefixOf(layer: any): string {
  const re = layer?.regexp
  if (!re || re.fast_slash) return ''
  let s: string = re.source || ''
  s = s.replace(/^\^/, '').replace(/\$$/, '')
  s = s.replace(/\\\/\?\(\?=\\\/\|\$\)$/, '') // strip trailing \/?(?=\/|$)
  s = s.replace(/\\\//g, '/') // unescape slashes
  s = s.replace(/\/\?$/, '') // strip trailing /?
  return s
}

function walk(stack: any[], prefix: string, out: RouteInfo[]): void {
  for (const layer of stack || []) {
    if (layer.route) {
      const rp = layer.route.path === '/' ? '' : layer.route.path
      const full = prefix + rp || '/'
      const methods = Object.keys(layer.route.methods || {}).filter((m) => layer.route.methods[m])
      for (const m of methods) out.push({ method: m.toUpperCase(), path: full })
    } else if (layer.name === 'router' && layer.handle?.stack) {
      walk(layer.handle.stack, prefix + prefixOf(layer), out)
    }
  }
}

function collectRoutes(): RouteInfo[] {
  const out: RouteInfo[] = []
  walk((app as any)._router?.stack || [], '', out)
  return out
}

function loadFixtures(): { extraGets: string[] } {
  const p = path.resolve(__dirname, '../preflight.fixtures.json')
  try {
    if (fs.existsSync(p)) {
      const j = JSON.parse(fs.readFileSync(p, 'utf8'))
      return { extraGets: Array.isArray(j.extraGets) ? j.extraGets.map(String) : [] }
    }
  } catch (e) {
    warnings.push(`Failed to parse preflight.fixtures.json, ignored: ${(e as Error).message}`)
  }
  return { extraGets: [] }
}

async function probe(base: string, p: string): Promise<ProbeResult> {
  const notes: string[] = []
  let level: ProbeResult['level'] = 'pass'
  try {
    const res = await fetch(base + p)
    const ct = res.headers.get('content-type') || ''
    let body: any = null
    let parseErr = false
    if (ct.includes('application/json')) {
      try {
        body = await res.json()
      } catch {
        parseErr = true
      }
    } else {
      await res.text()
    }

    if (res.status >= 500) {
      if (DB_CONFIGURED) {
        level = 'fail'
        notes.push(`HTTP ${res.status} (server error)`)
      } else {
        level = 'warn'
        notes.push(`HTTP ${res.status}, but no dataset DB configured (DATASETS_DATABASE_URL) — run uds-cli connect into backend/.env first, then re-check`)
      }
    } else if (res.status === 503) {
      level = 'warn'
      notes.push('HTTP 503 (data source not ready; commonly a missing table / wrong table name / unbound dataset)')
    } else if (res.status >= 400) {
      level = 'warn'
      notes.push(`HTTP ${res.status}`)
    }

    if (parseErr) {
      if (level === 'pass') level = 'warn'
      notes.push('Response is not valid JSON')
    } else if (body && typeof body === 'object') {
      // Unified response {code,message,data}: code != 0 means a business failure
      if ('code' in body && body.code !== 0) {
        if (level === 'pass') level = 'warn'
        notes.push(`business code=${body.code}: ${body.message ?? ''}`)
      }
      // Data loading: an empty list-type data → hint (catches "the endpoint returns no data")
      const data = 'data' in body ? body.data : body
      if (data == null) {
        if (level === 'pass') level = 'warn'
        notes.push('data is empty (null)')
      } else if (Array.isArray(data) && data.length === 0) {
        if (level === 'pass') level = 'warn'
        notes.push('empty list — confirm whether this is expected or the endpoint returns no data')
      }
    }

    return { path: p, status: res.status, ok: level !== 'fail', level, notes }
  } catch (e) {
    return { path: p, status: 0, ok: false, level: 'fail', notes: [`request error: ${(e as Error).message}`] }
  }
}

// Build the frontend AND actually serve the built output, to verify it runs — not just compiles.
// We serve dist/ with a tiny static server (SPA fallback to index.html) and fetch '/', asserting 200 + the
// React root (#root) is present. This catches a frontend that builds but produces a broken/empty page.
async function frontendBuildAndServe(): Promise<{ ok: boolean; detail: string }> {
  const fe = path.resolve(__dirname, '../../frontend')
  if (!fs.existsSync(path.join(fe, 'package.json'))) return { ok: true, detail: 'no frontend, skipped' }
  const r = spawnSync('npm', ['run', 'build'], { cwd: fe, encoding: 'utf8' })
  if (r.status !== 0) {
    const tail = ((r.stderr || '') + (r.stdout || '')).slice(-1500)
    return { ok: false, detail: `frontend build failed:\n${tail}` }
  }
  const dist = path.join(fe, 'dist')
  const indexPath = path.join(dist, 'index.html')
  if (!fs.existsSync(indexPath)) return { ok: false, detail: 'frontend built but dist/index.html is missing' }

  // Serve dist/ and probe '/'
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0])
    let fp = path.join(dist, reqPath)
    if (!fp.startsWith(dist) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
      fp = indexPath // SPA fallback
    }
    fs.createReadStream(fp).pipe(res)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`)
    const html = await res.text()
    if (res.status !== 200) return { ok: false, detail: `frontend served but '/' returned HTTP ${res.status}` }
    if (!/id=["']root["']/.test(html)) return { ok: false, detail: "frontend served but '/' has no #root mount node (broken build?)" }
    return { ok: true, detail: 'frontend builds and serves (index 200, #root present)' }
  } catch (e) {
    return { ok: false, detail: `frontend failed to serve: ${(e as Error).message}` }
  } finally {
    server.close()
  }
}

async function main() {
  const server = app.listen(0)
  await once(server, 'listening')
  const addr = server.address()
  const port = typeof addr === 'object' && addr ? addr.port : 0
  const base = `http://127.0.0.1:${port}`

  if (!DB_CONFIGURED) {
    warnings.push('DATASETS_DATABASE_URL/DATABASE_URL not configured: run `uds-cli connect | head -3 > backend/.env` before the check, otherwise the data / leak checks are unreliable')
  }

  const routes = collectRoutes()
  const fixtures = loadFixtures()
  // Callable GETs: GETs without path params (param routes with ":" are skipped) + concrete paths from fixtures.extraGets
  const getPaths = Array.from(
    new Set([
      ...routes.filter((r) => r.method === 'GET' && !r.path.includes(':')).map((r) => r.path),
      ...fixtures.extraGets,
    ]),
  )
  const skipped = routes.filter((r) => r.method === 'GET' && r.path.includes(':')).map((r) => r.path)

  // 1) endpoint smoke test
  const results: ProbeResult[] = []
  for (const p of getPaths) {
    const r = await probe(base, p)
    results.push(r)
    if (r.level === 'fail') hardFails.push(`${p} → ${r.notes.join('; ')}`)
    else if (r.level === 'warn') warnings.push(`${p} → ${r.notes.join('; ')}`)
  }

  // 2) memory-leak weak signal: repeatedly hit business GETs (excluding /api/health) and watch whether RSS keeps growing
  const memTargets = getPaths.filter((p) => p !== '/api/health')
  let memory: any = { checked: false }
  if (memTargets.length > 0) {
    for (let i = 0; i < 5; i++) for (const p of memTargets) await fetch(base + p).catch(() => {}) // warmup
    const rss0 = process.memoryUsage().rss
    for (let i = 0; i < PROBE_REPEAT; i++) for (const p of memTargets) await fetch(base + p).catch(() => {})
    const rss1 = process.memoryUsage().rss
    const grewMB = (rss1 - rss0) / 1024 / 1024
    const grewPct = rss0 > 0 ? ((rss1 - rss0) / rss0) * 100 : 0
    // Threshold: only flag when growth exceeds both 50MB and 30%, to cut noise; this is a smoke-level weak signal, not precise localization
    const suspect = grewMB > 50 && grewPct > 30
    memory = {
      checked: true,
      repeat: PROBE_REPEAT,
      targets: memTargets,
      rssStartMB: +(rss0 / 1024 / 1024).toFixed(1),
      rssEndMB: +(rss1 / 1024 / 1024).toFixed(1),
      grewMB: +grewMB.toFixed(1),
      grewPct: +grewPct.toFixed(1),
      suspectLeak: suspect,
    }
    if (suspect) warnings.push(`suspected memory leak (weak signal): after ${PROBE_REPEAT} rounds RSS grew +${grewMB.toFixed(1)}MB / +${grewPct.toFixed(1)}%, please confirm manually`)
  }

  server.close()

  // 3) frontend builds AND serves (runs, not just compiles)
  const frontend = await frontendBuildAndServe()
  if (!frontend.ok) hardFails.push(frontend.detail.split('\n')[0])

  const ok = hardFails.length === 0
  const report = {
    ok,
    base,
    dbConfigured: DB_CONFIGURED,
    routesProbed: getPaths,
    routesSkipped: skipped, // have path params, not auto-probed (add concrete paths via extraGets in preflight.fixtures.json)
    results,
    memory,
    frontend: { ok: frontend.ok },
    warnings,
    hardFails,
  }
  console.log(JSON.stringify(report, null, 2))
  console.log(`\n=== preflight: ${ok ? 'PASS ✅' : 'FAIL ❌'} ===`)
  console.log(`probed ${getPaths.length} endpoint(s); skipped (with params) ${skipped.length}; warnings ${warnings.length}; hard failures ${hardFails.length}`)
  if (frontend.detail) console.log(frontend.detail)
  if (warnings.length) console.log('\n[warnings]\n- ' + warnings.join('\n- '))
  if (hardFails.length) console.log('\n[hard failures]\n- ' + hardFails.join('\n- '))
  console.log('\nNote: advisory self-check, non-blocking; please confirm warnings manually before deciding to deploy.')
  process.exit(ok ? 0 : 1)
}

main().catch((e) => {
  console.error('preflight itself errored:', e)
  process.exit(1)
})
