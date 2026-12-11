# E-GOX — Ethiopia Green Opportunity Exchange

E-GOX is an open record of environmental work in Ethiopia. It maps environmental projects across the country, gives every planted tree a permanent digital identity and a QR tag, and records monitoring visits over time, so anyone can see what was planted, where it is growing and how it is doing.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Motion · Zod · Drizzle ORM + libSQL (SQLite locally, Turso when hosted) · MapLibre GL · Google Gemini (server-side) · Vitest · Playwright + axe.

Architecture, design decisions and known limitations: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Hosting: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## What it does

### Public website

| Page | What a visitor gets |
|---|---|
| **Home** (`/`) | A short branded entrance on the first visit of a session (skippable, never under reduced motion). The hero shows Ethiopia's true outline with every project on it: light beams show how many trees each project has recorded, and a tour moves from project to project, naming each one. Hover a marker for its name and place; click it for its card and a link to the project. Below: how one record connects a project, a tree and its visits; projects by stage; a tree's QR tag being scanned, with a tag-ID search; and what makes E-GOX different, leading to About. |
| **Projects** (`/projects`) | Search and filter by kind of work, stage and region. List, grid and map layouts share the same results; filters live in the URL, so any view can be shared. |
| **Project** (`/projects/[slug]`) | What the project is, where, its dated stage history, the trees planted under it and related projects. |
| **Map** (`/map`) | Every project on an interactive map of Ethiopia's regions, lakes and rivers, with the same filters and a list beside it. |
| **Trees** (`/trees`) | The register of every tree: search by ID, species, place or project; filter by condition, region and project. Each card shows its number of visits and one dot per visit, coloured by the condition seen. |
| **Tree** (`/trees/[id]`) | The tree's identity, its visits drawn as rings (one per dated visit, from planting day at the centre), its condition over time, every visit in order, where it grows and its QR tag (PNG, SVG or printable tag). |
| **Tag** (`/trees/[id]/tag`) | A print-ready identification tag. The QR code holds only the public address of the tree's profile. |
| **Assistant** (`/assistant`) | Questions about the projects, trees and the climate behind them, answered only from the live records, E-GOX guides and three reviewed publications. Every claim is cited, and the assistant says when its sources don't cover a question. A launcher on every public page opens a compact version. |
| **About** (`/about`) | The mission, how records connect (traced with a real record), how records are kept, what the assistant knows, questions and answers, and credits. |

Every page has link previews (Open Graph images generated from the record), canonical URLs and a sitemap.

### Management dashboard (`/admin`)

- **Overview:** counts, the trees and projects that need follow-up, and recent activity.
- **Projects and trees:** create, edit and delete, each deletion behind a confirmation. A project's address and a tree's ID (and so its QR code) never change while the record exists.
- **Drafts:** a new project or tree can be kept as a draft. Drafts appear only in the dashboard (marked "Draft"); they are absent from every public page, the map, the sitemap, link previews and the assistant. A tree inside a draft project stays hidden too. Publishing or returning to draft is one action on the record's page, logged in its history.
- **Monitoring:** record dated visits; the tree's status follows the most recent dated information. A visit dated before newer information is kept but does not change the status, and the dashboard says so. A manual status correction always needs a reason, shown publicly.
- **Assistant:** whether AI answers are on, the model in use, today's use of the daily allowance and what the knowledge base holds. The API key is never shown.
- **Safety:** every save is validated on the server, including that coordinates fall inside the chosen region, and a form opened before someone else saved the same record is refused rather than overwriting it.

### Motion and accessibility

Animations use transform and opacity, run once where they tell part of the story (entrance, headline, map tour, scroll reveals, QR scan), and are switched off for visitors who prefer reduced motion. Every page is checked with axe in the end-to-end suite, works from the keyboard, and has a list alternative to every map.

---

## Getting started

Requires Node.js 22.12 or newer and npm.

```bash
npm install
cp .env.example .env.local   # optional: every variable has a safe default or degrades gracefully
npm run dev                  # http://localhost:3000
```

`npm run dev` first runs `db:setup`, which applies migrations to the local SQLite file (`data/egox.db`) and loads the sample data only if the database is empty. Your edits are never overwritten; `npm run db:reset` restores the original records.

> If you pull new code while the dev server is running and a page reports a missing column, a migration was added: run `npm run db:migrate` (local only) or restart `npm run dev`.

**Local work never touches the hosted database.** Outside production a hosted `DATABASE_URL` is ignored and the local file is used. The hosted database is reached only through `db:remote:migrate` and `db:remote:setup`; `db:reset` never runs against it.

On start-up the server prints which features are active (public URL, admin, assistant mode). It never prints secret values.

## Environment variables

All variables are documented in [`.env.example`](.env.example), which contains placeholders only, and validated in one server-only module (`src/server/env.schema.ts`). Secrets stay on the server and are never committed.

| Variable | When unset |
|---|---|
| `APP_BASE_URL` | `http://localhost:3000` in development; **required in production**. The only source for QR codes, canonical URLs and link previews. |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | Local file `file:./data/egox.db`. The token is only for a hosted libSQL (Turso) database. |
| `ADMIN_PASSCODE`, `SESSION_SECRET` | Admin disabled (fails closed). Passcode 12+ characters, secret 32+ characters. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | The assistant shows the closest passages, labelled "Quoted from the sources". Recommended model: **`gemini-3.5-flash-lite`** (older Gemini 1.x/2.x models are being retired). Check with `npm run assistant:check`. |
| `ASSISTANT_MAX_RPM`, `ASSISTANT_MAX_RPD`, `ASSISTANT_VISITOR_RPM` | 8 a minute, 200 a day, 6 per visitor a minute. Keep them below the limits Google AI Studio shows for your project. |
| `RATE_LIMIT_SECRET` | Falls back to `SESSION_SECRET`, then a random key per start. |
| `TRUST_PROXY` | `false`. Set `true` behind a proxy that appends `X-Forwarded-For` (e.g. Vercel). |
| `MAP_STYLE_URL` | OpenFreeMap "positron" style. If it fails, the map still draws Ethiopia from local data. |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server (applies migrations first) |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run check` | Lint + typecheck + unit tests + format check |
| `npm test` | Unit and integration tests (Vitest) |
| `npm run test:e2e` | Production build, then Playwright on desktop and mobile with axe checks (first run: `npx playwright install chromium`) |
| `npm run db:migrate` | Apply pending migrations to the local database |
| `npm run db:setup` / `db:reset` | Migrate and load sample data into an empty database / replace all data with it |
| `npm run db:remote:migrate` / `db:remote:setup` | The same against the hosted database (requires a hosted `DATABASE_URL`) |
| `npm run db:generate` | Generate a SQL migration after changing `src/server/db/schema.ts` |
| `npm run assistant:check` | Confirm the configured Gemini model answers for your key |

## Deploying an update

1. **Migrate the hosted database first** when the update adds a migration (the drafts feature adds `drizzle/0003_drafts.sql`, two additive columns that default every existing record to published):
   ```bash
   npm run db:remote:migrate
   ```
2. **Check the hosted environment variables**, in particular `GEMINI_MODEL=gemini-3.5-flash-lite`, `APP_BASE_URL` and `TRUST_PROXY=true`.
3. **Deploy**, then open the homepage, a tree profile, its QR tag and the assistant, and ask one question.

Full instructions: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Data and provenance

- The projects, trees, contributors and monitoring visits shipped with the app are sample records written for E-GOX. They are not official or independently verified, and they are not evidence of real-world environmental impact.
- Each record shows who made it and when; monitoring visits are dated accounts of what was seen, not audits.
- The assistant cites its sources and says when they are not enough; it never invents citations.

## Credits

- Regional boundaries and national outline: OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0 (built into `public/geo/` and `src/config/` by `scripts/build-ethiopia-geo.mts`).
- Lakes and rivers: Natural Earth, public domain. Base map: OpenFreeMap (OpenMapTiles schema).
- Typefaces: Fraunces, Geist and Geist Mono; Bricolage Grotesque in link-preview images. All under the SIL Open Font Licence.

## What is not in this repository

Local databases (`data/`), environment files (`.env*` except `.env.example`), build output, test results, and local tooling and planning files (AI coding-assistant files such as `.claude/`, `CLAUDE.md`, `AGENTS.md` and `skills-lock.json`, internal planning documents and PDFs) are ignored by `.gitignore` and never committed.
