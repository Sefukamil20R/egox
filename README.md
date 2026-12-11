# E-GOX — Ethiopia Green Opportunity Exchange

A web-first climate platform for discovering environmental initiatives, exploring projects, learning about environmental action, and following illustrative contributions.

> **Sample data:** all project, tree, contributor, monitoring and location records are illustrative sample data. They are not official, independently verified, or evidence of real-world environmental impact, and E-GOX is not an official institutional platform.

## Product capabilities

- responsive public website introducing E-GOX, its mission and sample initiatives;
- climate assistant (`/assistant`) that answers only from the live project and tree records, E-GOX guides and three reviewed publications, cites every claim, and says when it has no reliable answer. With Gemini (free tier) it writes answers; without it, it shows the matching passages word for word. A quiet launcher on public pages opens a compact panel onto the same assistant, and can carry its conversation into the full page;
- digital tree identity: a searchable tree directory, public profiles with monitoring history, and QR codes that download as PNG or SVG or print as an identification tag;
- interactive map of illustrative environmental projects across Ethiopia;
- management dashboard (`/admin`): an overview of the records and the work they need, project and tree creation and editing, lifecycle status changes, monitoring visits and status corrections, each written with its history in one transaction and shown on the public pages at once.

Architecture, design decisions and known limitations are recorded in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod · Drizzle ORM + libSQL (SQLite) · Vitest · Playwright.

## Getting started

Requires Node.js 22.12 or newer (developed on Node 24) and npm.

```bash
npm install
cp .env.example .env.local   # optional: every variable has a safe default or degrades gracefully
npm run dev                  # http://localhost:3000
```

`npm run dev` first runs `db:setup`, which applies migrations to the local SQLite file (`data/egox.db`) and loads the sample data only if the database is empty. Your edits are never overwritten; use `npm run db:reset` to restore the original sample data.

Local work never touches a hosted database. Outside production, a hosted `DATABASE_URL` (for example a Turso address left in `.env.local`) is ignored and the local file is used instead, and the start-up summary says so. To connect the development server to a hosted database on purpose, set `ALLOW_REMOTE_DATABASE=true`. The `db:*` commands follow the same rule; the hosted database is reached only through `db:remote:migrate` and `db:remote:setup`, and `db:reset` never runs against it.

On startup the server prints which optional features are active (public base URL, admin, assistant mode). It never prints secret values. If a value is malformed, the server logs the exact problem and answers every request with an error until the value is fixed.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Generates route types, then `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Production build, then Playwright on desktop and mobile viewports, including axe accessibility checks. First run once: `npx playwright install chromium` |
| `npm run format` / `format:check` | Prettier |
| `npm run check` | lint + typecheck + unit tests + format check |
| `npm run db:setup` | Apply migrations; load sample data only into an empty database |
| `npm run db:reset` | Apply migrations and **replace all data** with the sample dataset |
| `npm run db:migrate` | Apply pending migrations only |
| `npm run db:remote:migrate` | Apply pending migrations to the hosted database (`DATABASE_URL` must be a hosted address) |
| `npm run db:remote:setup` | As `db:setup`, against the hosted database |
| `npm run db:generate` | Generate a new SQL migration after changing `src/server/db/schema.ts` |

## Environment variables

All variables are documented in [`.env.example`](.env.example), which contains placeholders only. They are validated in one server-only module (`src/server/env.schema.ts`).

| Variable | Default / behaviour when unset |
|---|---|
| `APP_BASE_URL` | `http://localhost:3000` in development; **required in production**. It is the only source for QR and canonical URLs: the request Host header is never used. Set it to your LAN address to scan QR codes with a phone. |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | Local file `file:./data/egox.db`; the token is only for a hosted libSQL database. Outside production a hosted address is ignored unless `ALLOW_REMOTE_DATABASE=true`. |
| `ADMIN_PASSCODE`, `SESSION_SECRET` | Admin disabled (fails closed). It needs a passcode of 12+ characters and a secret of 32+ characters. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Assistant shows matching passages, labelled as not AI-written. Free tier only; recommended model `gemini-3.5-flash-lite`; run `npm run assistant:check` to confirm the model works for your key and region |
| `ASSISTANT_MAX_RPM`, `ASSISTANT_MAX_RPD`, `ASSISTANT_VISITOR_RPM` | 8/min, 200/day, 6 per visitor per minute. Set them below the limits Google AI Studio shows for your project; they protect the free quota and are not a billing control |
| `RATE_LIMIT_SECRET` | Falls back to `SESSION_SECRET`, then a random key per server start |
| `TRUST_PROXY` | `false`: proxy IP headers are ignored, so all visitors share one assistant rate-limit bucket and one sign-in limit. Set `true` in production behind a proxy that appends `X-Forwarded-For` |
| `MAP_STYLE_URL` | OpenFreeMap "positron" vector style (no key). If it cannot load, the map still draws Ethiopia's boundaries and projects from local data. |

Secrets stay server-side and must never be committed.

## Management dashboard

Set `ADMIN_PASSCODE` (12+ characters) and `SESSION_SECRET` (32+ random characters, e.g. `openssl rand -base64 48`) in `.env.local` or the host's environment, restart, and open `/admin`. Without both, `/admin/login` says that sign-in is not set up and every management page redirects there.

- **Sign-in:** one shared passcode. Five attempts per client and fifty per site every 15 minutes. Each sign-in starts a new session that ends 30 days later, on sign-out, or with "Sign out of all devices". Changing either setting ends every session.
- **Records:** projects, trees and visits can be created, edited and deleted, each deletion behind a confirmation. Deleting a project keeps its trees; a tree can also be removed from a project without being deleted. Project addresses and tree IDs (and so their QR codes) never change while the record exists.
- **Tree status:** follows the most recent dated information, a monitoring visit or a manual correction. A visit dated before newer information is kept but does not change the status, and the dashboard says so. A correction always needs a reason, which is shown on the public profile.
- **Checks:** every save is validated on the server, including that coordinates fall inside the chosen region. A form opened before someone else saved the same record is refused instead of overwriting their change.

## Geography and credits

- Regional boundaries and the national outline: OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0. They are built into `public/geo/ethiopia-admin.geojson` and `src/config/ethiopia-geo.json` by `scripts/build-ethiopia-geo.mts` (see ARCHITECTURE D-17).
- Lakes and rivers: Natural Earth 1:10m, public domain.
- Base map: OpenFreeMap (OpenMapTiles schema, OpenStreetMap data). MapLibre shows its attribution on the map.
- Visitor-facing credits are on About → Maps and credits.

## Data and trust

- All projects, trees, contributors and monitoring visits are fictional sample records. This is stated here and in `docs/ARCHITECTURE.md`, not in the visitor interface (D-19).
- Contributors are fictional. Coordinates are placed inside the stated region; `src/config/ethiopia-geo.test.ts` enforces this.
- Monitoring events are sample history, not verified field observations.
- Do not invent source citations, impact claims, or institutional endorsements.
- Assistant answers cite their sources and say when the sources are not enough.

## Verification

`npm run check` runs lint, typecheck, unit and integration tests and the format check. `npm run test:e2e` builds the production app and runs the end-to-end suite on desktop and mobile viewports, with axe accessibility checks.
