# React + TypeScript + Vite Frontend

---

## Step 0: visual design discipline (a hard prerequisite before the first component)

> **Good looks come from method, not from copying one fixed palette.** The colors, style, and brand tone are yours to decide based on this task's register and theme scene; there is no "correct" color. The color values in the example token starter below are placeholders — choose your own per the scene, do not copy the example or another project. What is adjustable is the specific colors; what is non-negotiable is the method: use OKLCH (no `#000`/`#fff`), inject the brand hue into neutrals (no `gray-*` dead grays), keep adjacent font-size ratios ≥ 1.25, avoid the AI-slop structures the Charter lists (card grids / hero metrics / gradient text / modal overuse), and run the anti-slop self-check in Charter sections 4 and 5 after finishing each page.

**Before writing any component, first** `file_read` the root [`../DESIGN_CHARTER.md`](../DESIGN_CHARTER.md) and answer the 4 required questions in the `rationale` field:

1. **register** — is this task brand (the design *is* the product: landing / comparison / marketing / long-form) or product (the design serves a product: dashboard / admin / CRUD)?
2. **color strategy** — pick one of restrained / committed / full-palette / drenched, and state your reason.
3. **theme scene** — write one sentence with "place + lighting + user posture" so that light/dark falls out naturally (**no** category reflexes like "comparison page = dark").
4. **anti-AI-slop self-check** — tick through the Charter's 6 Absolute Prohibitions one by one.

> The Charter takes **priority over** this document's UI-framework defaults and over any component library's default tokens — e.g. if a library's default theme color violates the Charter's color strategy, **re-theme it**, do not settle.

Do not write the first line of a component until all 4 questions are answered.

---

## Step 0 companion: the default design baseline (copy it into `src/index.css` before writing components)

The template's `src/index.css` has only three tailwind directives — no palette / typography / motion — so **writing components directly looks ugly (default gray-white, no hierarchy)**.
So **before you start, copy the OKLCH design tokens below into `src/index.css`** (right after the three `@tailwind` lines), then **adjust `--brand-hue` and the accent according to the register / theme scene you defined in the DESIGN_CHARTER**. This is a "with-style" starting point; do not leave the placeholder values as-is.

```css
/* === Design tokens (copy below the three @tailwind lines; tune per register/scene, don't keep as-is) ===
   Colors are always OKLCH, no #000/#fff; neutrals carry the brand hue (chroma 0.005–0.012);
   adjacent font-size ratios ≥ 1.25; motion uses ease-out-quart. See the root DESIGN_CHARTER.md. */
:root {
  --brand-hue: 209;                                   /* placeholder blue-violet; re-pick per scene (warm brand 30–60, fresh 150–180, ...) */
  --bg:        oklch(0.99 0.005 var(--brand-hue));
  --surface:   oklch(0.97 0.008 var(--brand-hue));    /* card / section background */
  --text:      oklch(0.22 0.012 var(--brand-hue));
  --text-soft: oklch(0.45 0.010 var(--brand-hue));
  --border:    oklch(0.90 0.010 var(--brand-hue));
  --accent:    oklch(0.62 0.18 var(--brand-hue));     /* primary color; in restrained mode keep coverage ≤10% */
  --accent-fg: oklch(0.99 0.01 var(--brand-hue));     /* text on the primary color */
  --radius:    12px;
  --ease:      cubic-bezier(0.25, 1, 0.5, 1);         /* ease-out-quart */
}
* , *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, "PingFang SC", "Noto Sans SC", sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
```

Pick one of the two usage styles (**do not mix them**):
- **Tailwind-first**: in `tailwind.config.js` under `theme.extend.colors`, map `bg/surface/text/accent/border` to the CSS variables above (`accent: 'var(--accent)'`, ...), and use `bg-surface text-text border-border rounded-[var(--radius)]` etc. in components.
- **Native-class-first**: in index.css, write base classes like `.btn / .card / .input` on top of the tokens, and apply them directly in components.

Hard rules (consistent with DESIGN_CHARTER): **no pure black `#000` / pure white `#fff`** (use the near-black/near-white in the tokens); **neutrals carry the brand hue** (no dead `gray-*`); **pull font sizes into a clear hierarchy** (≥1.25 ratio, not all 14px); use a uniform `transition: ... var(--ease)` for transitions.

---

## 1. Project structure

Below is the full frontend directory structure. Files marked `[provided]` come from the template (a minimal skeleton that already passes `npm run build`; edit their contents during development); files marked `[create]` / `[as needed]` are created by you.
**Put all source under `frontend/src/`; do not create another `src/` at the project root.**

```
frontend/
├── index.html              [provided] Vite entry HTML, with <div id="root"> and <script src="/src/main.tsx">
├── package.json            [provided] dependency config (do not touch)
├── vite.config.ts          [provided] Vite config: port 3000, @ alias, /api /auth proxied to the backend (do not touch)
├── tsconfig.json           [provided]
├── tsconfig.node.json      [provided]
└── src/
    ├── main.tsx            [provided] React mount point: ReactDOM.createRoot mounts to #root, imports global styles
    ├── App.tsx             [provided] Root component skeleton (placeholder page; replace with your layout/routes)
    ├── index.css           [provided] Global styles (already imports the three tailwind directives)
    ├── vite-env.d.ts       [provided] Vite type declarations
    ├── api/
    │   └── index.ts        [provided] API request wrapper, adapts the unified backend response {code, message, data} (includes a todoApi example)
    ├── components/         [create] Shared components
    ├── pages/              [as needed] Page components
    └── types/
        └── index.ts        [auto-generated] Generated by running npx tsx scripts/gen-types.ts; types come from the backend models
```

---

## 2. Build requirements

- `npm run build` (i.e. `vite build`) **must succeed**.
- Vite uses `frontend/index.html` as the entry and resolves the `<script src="/src/main.tsx">` in it.
- Build output goes to `frontend/dist/` and is served by the backend as static assets (SPA mode).
- The template provides `index.html` and `src/main.tsx`; **do not delete or move them** — deleting them or moving them outside `frontend/src/` makes the build fail immediately.

---

## 3. Tech stack & conventions

- **Core**: React + TypeScript + Vite.
- **UI framework**: shadcn/ui or Ant Design + Tailwind CSS recommended.
- **Directory structure**: strictly separate components (shared components), pages (pages), api (API requests), and types (TS definitions).

---

## 4. API request conventions

All backend endpoints return a unified format: `{ code: 0, message: "OK", data: T }` (code=0 success, non-zero failure).

API-layer wrapper example (`src/api/index.ts`):

```typescript
interface ApiResponse<T> { code: number; message: string; data: T | null }

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options })
  const json: ApiResponse<T> = await res.json()
  if (json.code !== 0) throw new Error(json.message)
  return json.data as T
}

export const todoApi = {
  list: () => request<Todo[]>('/api/todos'),
  create: (title: string) => request<Todo>('/api/todos', {
    method: 'POST', body: JSON.stringify({ title })
  }),
  update: (id: number, data: Partial<Todo>) => request<Todo>(`/api/todos/${id}`, {
    method: 'PUT', body: JSON.stringify(data)
  }),
  delete: (id: number) => request<void>(`/api/todos/${id}`, { method: 'DELETE' }),
}
```

> `vite.config.ts` already proxies `/api` and `/auth` to the backend (localhost:8000); just use relative paths.

---

## 5. Type definitions

- **Before** development, run `npx tsx scripts/gen-types.ts` to generate `src/types/index.ts`.
- Type definitions have the backend `models/` as their **single source of truth**; **do not** hand-write duplicate type definitions, to avoid contract drift.

---

## 6. Core features & interactions

- **CRUD completeness**: a list page must include query filtering, pagination controls, refresh, and an "actions" column.
- **Action-column interactions** must be fully implemented: view details, edit (with data pre-filled), delete (with confirmation).
  - "View details" defaults to one of: inline expand / standalone detail page / right-side drawer; **reserve Modal for cases that must interrupt the main flow** — avoid the modal-first anti-pattern.
  - Confirmation for destructive actions like delete **may** use a Modal — that is Modal's legitimate use.
  - For visual / design decisions see the root [`../DESIGN_CHARTER.md`](../DESIGN_CHARTER.md); required reading before the first component.
- **Empty-state handling**: you must handle the UI feedback for empty lists, loading, and request errors.
- **Form validation**: all create / edit forms must include required-field and format validation.
