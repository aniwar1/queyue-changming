# Express + TypeScript Backend

An Express + TypeScript + PG backend framework designed for AI-agent-assisted development.

## Features

- **Layered architecture**: models → services → routes, cleanly separated.
- **PG database**: connects to datasets via `DATASETS_DATABASE_URL` — obtained with the credential command in development, injected by the platform in production. (MySQL compatibility is retained only for the legacy `enable_database` mode.)
- **Type sync**: `models/` is the single source of truth for types, synced to the frontend automatically.
- **Built-in auth**: OAuth SSO + access control, works out of the box.

---

## 1. Universal datasets & connection (read this first)

To get the connection string in development, run `uds-cli connect` once at the **project root** and write the first 3 lines into `backend/.env`:

```bash
uds-cli connect | head -3 > backend/.env
# Writes DATASETS_DATABASE_URL / DATASETS_DATABASE_TYPE / DATASETS_MANIFEST; credentials valid for 1h
```

- A single connection reads **all bound universal datasets** (the manifest lists them automatically); reference them in code with `tableOf(dataset_id, table)`, where **dataset_id is a string uid** (not a number).
- The default DB role is **read-only**. To **create tables / write data** in a dataset, use `uds-cli exec --mode writer "..."` / `uds-cli import` directly against the dataset (not at app runtime).

### Two facts that are easy to get wrong

1. **The manifest in `.env` is only for local `npm run dev`; it is not the one used for deployment.** On publish, the platform independently rebuilds the pod's `DATASETS_MANIFEST` and injects an **app-level credential (never expires)**; it **does not read your `.env`** — hand-crafting `.env` for deployment is wasted effort.

2. **dataset_id is a string uid (e.g. "2ncrjfulonrx"), not a number.** Passing a number fails to find the dataset and errors out.

---

## 2. Project structure

```
backend/
├── src/
│   ├── index.ts            # Startup entry
│   ├── app.ts              # Express instance
│   ├── db.ts               # Database abstraction (do not change the interface)
│   ├── response.ts         # Unified API response format
│   ├── auth/               # Auth module (do not modify)
│   ├── models/             # Type definitions (single source of truth)
│   │   └── todo.ts
│   ├── services/           # Business logic
│   │   └── todo.service.ts
│   └── routes/             # Routes (thin layer, call services)
│       └── todo.routes.ts
├── tests/
│   ├── setup.ts            # Global test config (must read)
│   ├── helpers.ts          # Assertion helpers
│   ├── services/           # Service-layer tests
│   │   └── todo.service.test.ts
│   └── routes/             # Route-layer tests
│       └── todo.routes.test.ts
├── vitest.config.ts
└── tsconfig.json
```

---

## 3. Core modules

### 1. Database `src/db.ts` + datasets `src/datasets.ts`

- PG placeholders are `$1 $2`, **not** the `?` of SQLite/MySQL.
- `db` may be `null` (the app has no database bound); check for null before using it.

> **Do the null check inside the function body, not at module top level.** A top-level `if (!db) throw ...` crashes the process at import time, so no business routes get registered (observed as a K8s Pod CrashLoopBackOff). The `requireDb()` pattern the template provides lives inside service functions and only checks for null when called.

The snippet below is **inside a service function body** (not at module top level); assume it is written inside some `async function listOrders(...)`:

```typescript
// File: src/services/order.service.ts
import { db, type Database } from '../db.js'
import { tableOf } from '../datasets.js'

// Bad example (anti-pattern) — do NOT put this at module top level:
//    if (!db) throw new Error('Database not configured')   // throws at import time, process crashes
//    const orders = await db.query(...)                    // a top-level await also breaks the import

// Correct — wrapped in a function body, null-checked only when called:
function requireDb(): Database {
  if (!db) throw new Error('Database not configured. Run: uds-cli connect (writes backend/.env at the project root)')
  return db
}

export async function listBloggers(): Promise<Blogger[]> {
  // Query the universal dataset (build the fully-qualified name with tableOf; dataset_id is a string uid, never hardcode the schema)
  return requireDb().query<Blogger>(
    `SELECT id, nickname FROM ${tableOf('2ncrjfulonrx', 'bloggers')} WHERE followers > $1`,
    [minFollowers]
  )
  // For a single dataset you can also use a bare table name: `SELECT ... FROM bloggers ...` (search_path already points to your dataset schema)
}
```

**Reference rules:**

- **dataset_id is the universal dataset's string uid** (e.g. `'2ncrjfulonrx'`); reference it with `tableOf('2ncrjfulonrx', 'bloggers')`; **passing a number raises a "not bound" error**.
- For a single dataset you can use a **bare table name** (search_path already points to your schema); **when JOINing across multiple datasets, qualify explicitly with `tableOf`** to avoid name collisions.
- The default DB role is **read-only** (the app does not write to the DB at runtime). To write dataset data / create tables, use `uds-cli exec --mode writer` / `uds-cli import` against the dataset.
- Inspect **tables / columns** with `listTables(dataset_id)` / `columnsOf(dataset_id, 'table')` (structure is injected via the manifest), or `uds-cli tables` / `uds-cli inspect`.
- Do not hardcode the real schema name (e.g. `uds_2ncrjfulonrx`) — it may differ per environment; `tableOf` resolves it automatically.
- When the app displays data, **query it live; do not bake results into static JSON / the frontend** — after the dataset is updated, a live query automatically picks up the latest values.

### 2. Unified response `src/response.ts`

```typescript
import { successResponse, errorResponse } from '../response.js'

// Success response
res.json(successResponse(data, 'OK'))
// {"code": 0, "message": "OK", "data": {...}}

// Error response
res.status(400).json(errorResponse('Invalid parameters'))
// {"code": 1, "message": "Invalid parameters", "data": null}
```

### 3. Route registration `src/app.ts`

```typescript
import xxxRouter from './routes/xxx.routes.js'

// Register after authRouter
app.use('/api/xxx', xxxRouter)
```

---

## 4. Development workflow

### Stage 1: define tables + models

**First determine the data source, then decide whether you need to create tables (in most cases you do not need to create tables in the app):**

| Data source | Where the data lives | What the backend does | Need CREATE TABLE? |
|---|---|---|---|
| **Universal dataset** (data is already in the dataset, or you created/loaded it with `uds-cli exec --mode writer` / `import`) | Already in PG (`uds_{dataset_id}` schema) | `uds-cli connect` to PG → query with `tableOf(dataset_id, table)` | **No** — the table already exists; the app is read-only at runtime by default |
| Legacy `enable_database` own business DB | Your own DB | The CREATE TABLE example below | Yes |

> Default to PostgreSQL: an app's data is almost always already in a universal dataset, so **the first step is to connect and query with `tableOf`, not to write SQL first**. Use `uds-cli` to create tables / load data into a dataset; do not create them in app code. Only the "legacy enable_database own DB" case uses the table-creation flow below.

A universal dataset is read-only to the app by default; app code **does not create / alter tables at runtime**. If it is the user's own business DB (legacy `enable_database` mode), here is a PG-style table example:

```sql
-- migrations/002_create_orders.sql (PG-style example; only for the legacy enable_database own DB; create universal-dataset tables with uds-cli)
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  total NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

```typescript
// src/models/order.ts
export interface Order {
  id: number
  status: 'pending' | 'paid' | 'shipped' | 'completed'
  total: number
  created_at: string
}
```

### Stage 2: implement the service layer

```typescript
// src/services/order.service.ts
import { db, type Database } from '../db.js'
import { tableOf } from '../datasets.js'
import type { Order } from '../models/order.js'

function requireDb(): Database {
  if (!db) throw new Error('Database not configured. Run: uds-cli connect')
  return db
}

export async function listOrders(): Promise<Order[]> {
  return requireDb().query<Order>(
    `SELECT * FROM ${tableOf('2ncrjfulonrx', 'orders')} ORDER BY created_at DESC`
  )
}

// Note: a universal dataset is read-only to the app by default; the write example below only applies to the "own business DB" case (legacy enable_database mode)
export async function createOrder(total: number): Promise<Order> {
  const _db = requireDb()
  const rows = await _db.query<Order>(
    `INSERT INTO orders (status, total) VALUES ($1, $2) RETURNING id, status, total, created_at`,
    ['pending', total]
  )
  return rows[0]
}
```

### Stage 3: implement the route layer

```typescript
// src/routes/order.routes.ts
import { Router } from 'express'
import * as orderService from '../services/order.service.js'
import { successResponse, errorResponse } from '../response.js'

const router = Router()

router.get('/', async (req, res) => {
  try {
    const orders = await orderService.listOrders()
    res.json(successResponse(orders))
  } catch (error) {
    console.error('listOrders error:', error)   // log the real error to the backend logs, don't just swallow it
    res.status(500).json(errorResponse(error instanceof Error ? error.message : 'Server error'))
  }
})

export default router
```

> **Async routes must use try-catch.** Express 4 does not automatically forward an async route's rejected promise to the global error handler — **a route missing try-catch + a service that throws** (a PG query error, `tableOf()` failing to resolve a schema, etc.) makes the request **hang forever**, and the client sees `curl HTTP_CODE:000 SIZE:0` and mistakes it for a network / curl problem when it is actually an app-layer bug. The template's `app.ts` already mounts a global fallback error handler, but **it only fires on an explicit `next(err)`** — an async throw is not forwarded automatically.

Register in `app.ts`:

```typescript
app.use('/api/orders', ordersRouter)
```

### Stage 4: sync types to the frontend

```bash
npx tsx scripts/gen-types.ts
```

---

## 5. Troubleshooting: curl gets no response / HTTP_CODE:000 / request hangs

Usually this is **not a curl / network problem**, it is inside the backend:

| Symptom | Real cause | How to check |
|---|---|---|
| `curl HTTP_CODE:000 SIZE:0` | A route's async throw was not caught; the request hangs until the client times out | Check the backend log for `Unhandled route error`; add try-catch + `next(err)` to the route, or return errorResponse |
| One API hangs but `/api/health` works | A PG query in that route's service is stuck, the pool's connections get exhausted, and later requests block acquiring a connection | The template's `db.ts` already sets `statement_timeout=10s` + `connectionTimeoutMillis=5s`, so it auto-aborts and errors after 10s; the agent gets the precise PG error and can pinpoint it |
| All APIs return `{code:1, "Database not configured"}` | `db === null` — `DATASETS_DATABASE_URL` / `DATABASE_URL` env not set | In development run `uds-cli connect | head -3 > backend/.env` at the project root; in K8s it is injected by the platform via envFrom |
| `Dataset N is not bound to this app` | `DATASETS_MANIFEST=[]` or does not include dataset_id=N | Bind the dataset to the current project on the product side; or confirm the dataset_id given in the prompt is correct |

---

## 6. Writing & running tests

1. Read `tests/setup.ts` and `tests/helpers.ts` before writing tests.
2. **Be sure** to generate tests for all service methods and API endpoints.
3. Run the tests:

```bash
npm test                 # all tests
npm run test:services    # service-layer tests
npm run test:routes      # route-layer tests (run type sync only after they all pass)
```

4. Fix issues and re-test until everything passes.

---

## 7. Starting the dev server

```bash
# Install dependencies
npm install

# Get the PG connection (writes backend/.env) — run at the project root:
uds-cli connect | head -3 > backend/.env   # universal-dataset connection string, credentials valid for 1h

# Deploy: package the project root → upload → publish; the platform independently rebuilds the manifest + injects the app-level credential (never expires), and does not read your .env.
# Legacy enable_database mode: configure DATABASE_URL in backend/.env yourself.

# Start development (hot reload) — foreground, interactive
npm run dev

# Backend runs on http://localhost:8000
```

> **Do not use `npm run dev` for background / unattended startup (verification, CI, screenshots, etc.).** `tsx watch` treats stdin as an interactive channel, and once stdin is closed (`nohup`, `&`, redirect to EOF) it exits immediately, showing up as "the backend won't start / dies right after starting". For background runs, use a process **without watch**:
> ```bash
> # Option 1: run the source directly (no hot reload, simplest)
> npx tsx src/index.ts > /tmp/backend.log 2>&1 &
> # Option 2: build, then run with a plain node process
> npm run build && npm run start > /tmp/backend.log 2>&1 &
> ```
> Once it is up, probe it with `curl -s http://localhost:8000/api/health` and check the log at `/tmp/backend.log`.

It also runs without a dataset bound (`db === null`; a pure display page works fine).
