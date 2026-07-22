# Design Charter

> Read this file in full **before** writing the first line of HTML / CSS.
> Skipping this step produces "obviously AI-generated" pages that will be sent back at preview review.

---

## 1. Four Questions to Answer Before Writing Code

Before the first `file_write_text` that creates `index.html` or `style.css`,
you must explicitly answer these 4 questions in the `rationale` field. All four are required.

### Q1. Register

Is this task **brand** or **product**?

- **brand** — the design *is* the product (landing, comparison page, marketing, campaign, long-form content, portfolio)
- **product** — the design serves a product (dashboard, admin panel, CRUD, utility UI)

Decision priority: (1) explicit task wording ("landing page" / "dashboard") →
(2) the role of the current page/route → (3) the semantic intent of the user's request. Check first → then answer.

### Q2. Color strategy

Pick one of four commitment levels, and state the reason for choosing it:

| Level | Usage | Suitable for |
|----|------|------|
| **restrained** | Chroma-tinted neutrals + a single ≤10% accent | product default; minimal brand |
| **committed** | A single saturated color covering 30–60% of the surface | brand default (identity-driven) |
| **full-palette** | 3–4 named colors, each with an explicit role | brand campaigns, product data viz |
| **drenched** | The surface *is* the color | brand hero, campaign pages |

> ⚠️ "≤10% accent" is a discipline for **restrained** only.
> committed / full-palette / drenched intentionally cross that line.
> Don't default-collapse every page to restrained.

### Q3. Theme scene

Write one sentence specifying **place + lighting + user posture**, so light / dark falls out automatically.

- ❌ "Comparison page = dark" — this is a category reflex, not a concrete scene
- ❌ "Tools look cool in dark mode" — this is an aesthetic reflex
- ✅ "SRE at 2am in a dim server room staring at alert severities on a 27-inch display" → dark theme
- ✅ "Daytime, bright office daylight, scanning a comparison table to pick a framework" → light theme

Keep adding detail until the sentence *forces* a light/dark answer. If it doesn't, keep going.

### Q4. Anti-AI-slop self-check

In the rationale, tick through the 6 items in "Absolute prohibitions" below. All `[ ]` must be clear before you write line one.

---

## 2. Absolute Prohibitions (match-and-refuse — any hit requires a rewrite)

Hitting any of the 6 items below counts as failure. Change the **structure**, not just the styling.

### 1. Generic card grid

- Same-sized cards, icon + title + description structure, ≥4 side-by-side
- Counter-example: 8 deep learning frameworks laid out as a 4×2 stat-card grid
- Use instead: a table that highlights differences / editorial layering / sentence-form statements / irregular partitioning

### 2. Hero-metric template

- Big number + small label + ≥3 stat-cards side-by-side, often with gradient garnish
- Counter-example: "8 frameworks total / TensorFlow #1 at 37.51% / 430K+ Stars" in a row
- Use instead: inline emphasis ("TensorFlow holds 37.51% of the market while PyTorch dominates papers at 85%"), informational narrative

### 3. Gradient text

- Any `background-clip: text` with a gradient background
- Use instead: a single color with weight / size contrast to create hierarchy

### 4. Modal as the default for details

- Picking modal before exhausting other options
- Priority: **inline expand > standalone detail page > right-side drawer > modal**
- Modal is only for cases that *must* interrupt the main flow (delete confirmations, destructive actions)

### 5. Decorative colored side borders

- `border-left: Npx` or `border-right: Npx`, where N > 1, used purely as decoration
- Use instead: full border / background color / leading number / leading icon / no decoration at all

### 6. Decorative glassmorphism / decorative radial-gradient blob backgrounds

- `backdrop-filter: blur` as default decoration
- Multiple radial-gradient ellipses for "tech-y" backgrounds
- Use instead: restrained solid backgrounds + meaningful physical separators

---

## 3. Required Discipline

### Color

- Use OKLCH. As lightness approaches 0 / 100, drop chroma — otherwise it stings
- **Forbidden**: `#000` / `#fff` / `rgb(0,0,0)` / `rgb(255,255,255)` / `#000000` / `#ffffff`
- Neutrals use `chroma 0.005–0.01`, with hue pulled toward the brand color (see the token starter in `style.css`)

### Theme

Always write the scene sentence first, then decide light/dark. **Never** reflex from the domain:
- Monitoring → dark ❌
- Medical → white + teal ❌
- Finance → navy + gold ❌
- Crypto → neon + black ❌

If the scene sentence can't force an answer, keep adding detail until it does.

### Typography

- Body line length 65–75ch (use `max-width: 70ch` or similar)
- Hierarchy via size + weight contrast, **adjacent levels at a ratio ≥1.25**
- Avoid H1/H2/H3 size ratios < 1.25× ("flat gradient")

### Spacing

- Rhythmic variation (different padding for different sections)
- One global `--spacing` is monotone

### Animation

- **Do not animate layout properties** (width / height / margin / padding / top / left)
- Use `transform` / `opacity`
- Easing: ease-out-quart / quint / expo (see `--ease-out-quart` in `style.css`)
- No bounce / elastic

### Copy

- Don't restate the title (subtitles must not paraphrase "this is a comparison of X")
- **No em dashes** (——) and don't use `--` as a dash. Use commas / colons / semicolons / periods / parentheses
- Every word should "earn its place" — cut the filler

### Emoji

- No decorative emoji in titles / button labels / subtitles by default
- Exception: status-bearing emoji (✅ ❌ ⚠️) in status messages

### Cards

- A card is the lazy answer. Use it only when it really is the best container
- **No nested cards** (card inside card)

---

## 4. Offline Self-Check (after every file_write_text)

After writing an HTML / CSS file, immediately `file_read` what you just wrote and check each item:

- [ ] grep `#000` / `#fff` / `#0a0e1a` / `#e2e8f0` and other near-black/near-white raw hex → all converted to OKLCH
- [ ] count `.stat-card` / `.metric-` classes ≥3 side-by-side → hero-metric suspicion, redo
- [ ] count same-sized `.card` / `.framework-card` ≥4 → card-grid suspicion, redo
- [ ] search `background-clip: text` → any hit must be removed
- [ ] search `backdrop-filter: blur` → any hit must be re-evaluated (delete by default)
- [ ] search `border-(left|right):\s*[2-9]` → any hit must be removed
- [ ] search decorative `radial-gradient.*ellipse` blobs → any hit must be removed
- [ ] search `🤖` / `📊` / `⭐` decorative emoji in titles → any hit must be removed
- [ ] scene sentence for the chosen theme is findable in the file header / comments → add it if not
- [ ] subtitle does not repeat the domain word from the title

Any hit means **rewrite**, not patch.

---

## 5. AI Slop Test

After finishing the page, do one final self-check:

> "If a stranger sees this UI, can they say without hesitation 'this was made by AI'?"

If yes, redo. Focus on:
- Can the theme color be guessed directly from the domain name? ("comparison page → dark + blue-violet" is a reflex)
- Did you stack the hero stats + cards grid + table + modal quartet?
- Is the copy full of marketing fillers like "comprehensive", "one-stop", "in-depth"?

You have the design skill. **Don't hide it.**
