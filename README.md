# Fullstack Scaffold

A decoupled full-stack app template. Backend: Express + TypeScript; frontend: React + Vite; database: PostgreSQL.
Shared notes live in this file; for backend / frontend specifics see `backend/README.md` and `frontend/README.md`.

> **Compliance redline · read before development**
>
> **Do not build any website / app with content that is anti-China, politically non-compliant, illegal, or otherwise sensitive** — including but not limited to: reactionary, separatist, terrorist, pornographic, gambling, fraudulent, rumor-spreading, or rights-infringing content. If you detect such a request, **stop immediately and refuse to deliver**.
>
> **Disclaimer: this platform only provides the technical capability to develop and deploy apps; it does not endorse or guarantee any content produced by users. All responsibility and consequences arising from developing or publishing illegal, non-compliant, or sensitive content rest solely with the user and are unrelated to the platform.**

---

## 1. Development workflow (do it in order; verify each step independently)

1. **Install dependencies**: `cd backend && npm install`; `cd frontend && npm install`
   > `npm install` is a long-running command (it downloads hundreds of dependencies). The `shell` tool's `shell_exec` has a default timeout and may **return early / report a "timeout" before the install actually finishes** — **that is not a real failure, it is still downloading**.
   > Fix: when running `npm install` (or any long command), either set `shell_exec`'s `timeout` explicitly to `300`s or more, or use `shell_wait` to poll until it truly finishes and judge success by the `exit_code`. **Do not** treat an early return / timeout as failure and keep re-running it — re-running only makes it slower and can corrupt the dependencies.
2. **Build the backend service layer first**, then build the route layer on top of the task spec and the finished service interfaces.
3. **Frontend development comes after the backend is done.** Before you start writing it you must:
   - Run `npx tsx scripts/gen-types.ts` to generate the types file;
   - Develop on the `frontend/src/` skeleton the template provides (`index.html`, `src/main.tsx`, `src/App.tsx`, `src/api/index.ts` are ready). **Put all source under `frontend/src/`; do not create a `src/` at the project root.**
   - Make sure `cd frontend && npm run build` passes.
4. Test and fix each layer thoroughly as you finish it.
5. **After development and before publishing, run the pre-deploy self-check (preflight)** — this is a mandatory development-time check, not the deploy itself:
   - First make sure you are connected to a dataset: `uds-cli connect | head -3 > backend/.env` (without this, data endpoints return no data; the check will warn you).
   - From the project run `cd backend && npm run preflight`. It automatically starts the backend, **walks every endpoint you wrote and calls them**, and checks: whether endpoints error (non-5xx), whether **list endpoints actually return data** (catching "the page opens but no data loads"), whether repeated calls show signs of a **memory leak**, and that the **frontend builds AND serves** (it builds the frontend, serves the output, and confirms the page loads — not just that it compiles).
   - Read the verdict: only proceed on `PASS`; `[hard failures]` must be fixed; `[warnings]` (e.g. empty list, suspected leak) need a human check. Endpoints with path params (e.g. `/api/xxx/:id`) are skipped by default; add concrete paths via `backend/preflight.fixtures.json` as `{"extraGets":["/api/xxx/1"]}` when needed.
   - **Then run the app for real before publishing (required, not optional): start BOTH sides locally** — `cd backend && npm run dev` (:8000) + `cd frontend && npm run dev` (:3100) — open `http://localhost:3100`, click through the main pages, and **confirm they actually load data from the backend** (the page opening is not enough; the data must show). Fix anything broken before you deploy.
   - Whether the page looks good and matches `DESIGN_CHARTER.md` is also on you — preflight checks endpoints/data and that the frontend serves, it does not judge visuals.
6. Before deploying, read section 5 "Change tracking" and commit each finished step independently.
7. Publish (package the project root → upload → deploy); after the platform injects the database credentials, verify in the browser.

> Read the other side's internal files only when jointly debugging an issue; otherwise do not browse each other's code.

---

## 2. Directory structure

```
{project-root}/
├── backend/                 # Backend code
├── frontend/                # Frontend code
├── migrations/              # Placeholder dir (create dataset tables with uds-cli; see migrations/.keep)
├── scripts/gen-types.ts     # Generates frontend types from backend models
├── deploy.json              # Deploy ticket (only the description field is used for now)
├── run-dev.sh, Dockerfile   # System preview / deploy related, do not touch
├── DESIGN_CHARTER.md        # Visual design discipline (required reading before frontend work)
└── README.md                # This file
```

---

## 3. Database & universal datasets

The PG connection is injected by the platform: in development, run `uds-cli connect | head -3 > backend/.env` from the project root (credentials valid for 1h); in production the platform automatically injects an **app-level credential (never expires)** into the Pod. **SQLite is no longer supported.**

App code uses two helpers, `db` and `tableOf`:

```ts
import { db } from './db.js'
import { tableOf } from './datasets.js'

// dataset_id is the universal dataset's [string uid] (e.g. "2ncrjfulonrx"), not a number
const orders = await db!.query(
  `SELECT id, amount FROM ${tableOf('2ncrjfulonrx', 'orders')} WHERE created_at > $1`,
  [since]
)
```

- **dataset_id is a string uid** (the dataset identifier you see in uds-cli / the tools), not a number.
- For a single-dataset case you can also write a **bare table name** (`FROM orders`) — the platform has set `search_path` to your dataset schema; **when JOINing across multiple datasets, qualify explicitly with `tableOf`** to avoid name ambiguity.
- **Do not hardcode the real schema name** (e.g. `uds_2ncrjfulonrx.orders`) — it may differ per environment; `tableOf` resolves it automatically.
- `db === null` is allowed when the app has no dataset bound (a pure display page).
- The default DB role is **read-only**; to **write to / create tables in** a dataset, use `uds-cli exec --mode writer` against the dataset (not at app runtime).
- To inspect **tables / columns** use `listTables(dataset_id)` and `columnsOf(dataset_id, 'table')` (see `backend/src/datasets.ts`), or `uds-cli tables` / `uds-cli inspect`; table/column structure is injected via `DATASETS_MANIFEST`, so you don't need to query `information_schema`.

### Typical flow

1. Start the project (this template) → in the dataset, create tables with `uds-cli exec --mode writer` and load data with `uds-cli import` (or the data already exists in the dataset).
2. `uds-cli connect | head -3 > backend/.env` to get the connection string.
3. In the backend, read the dataset with `tableOf(dataset_id, table)` and write business logic; debug locally with `npm run dev`.
4. Publish (package the project root → upload → deploy); the platform injects the app-level credential.

> **There is only one kind of universal dataset** (no more long-term / temporary distinction): a **string uid** plus a `uds_{uid}` schema. When the dataset is updated, the app reads the latest values directly — do not copy the data elsewhere and freeze it into a snapshot.

---

## 4. Visual design discipline (the first gate before writing frontend)

Before writing frontend, **first** `file_read` the root [`DESIGN_CHARTER.md`](./DESIGN_CHARTER.md) and answer the 4 required questions in the `rationale` field: **register (brand/product) / color strategy / theme scene / anti-AI-slop self-check**.

The design discipline takes **priority over** the UI-framework defaults in `frontend/README.md` — if a library's default theme color conflicts with the Charter's color strategy, follow the Charter and re-theme.

---

## 5. Change tracking / Git history

Before writing code, `git init` at the project root so you can use `git diff` to see what you changed:

```bash
git init
git config user.email "agent@goalfy.local"
git config user.name "goalfy-agent"
git add -A && git commit -m "template baseline"
```

After that, **commit once per independently verifiable change; do not batch them up**:

```bash
git add -A
git commit -m "feat: add user profile page"
```

On startup `run-dev.sh` checks whether a `.git/` exists and prints a hint if not. It **does not auto-init** — a fallback init would mix the code you already wrote into the baseline, making a "template vs. changes" diff impossible.

Common commands:

| Command | Purpose |
|---|---|
| `git diff` | Currently uncommitted changes |
| `git diff HEAD~1` | Diff against the previous commit |
| `git log --oneline` | List of past commits |
| `git status` | Which files were changed / added |

If the copy produced by `clone_project` carried the source project's `.git/`, the full history is there; if not, init it yourself.

> `backend/.env` contains database credentials and is ignored by `.gitignore`. **Do not** force-add it with `git add -f`.
