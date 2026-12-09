# E-GOX — Architecture and decision log

This document grows phase by phase. The full plan lives in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

## Decision log

Each entry records the decision, the alternatives considered, the reason, and the consequence.

### D-01 · Manual Next.js setup instead of `create-next-app`
- **Alternatives:** run `create-next-app` in the repository; scaffold elsewhere and copy files in.
- **Reason:** `create-next-app` refuses non-empty folders containing `README.md`/`CLAUDE.md`. Writing the handful of config files by hand keeps every file intentional and keeps the existing docs untouched. The configs mirror the official Next.js 16.5.1 template (checked from the published package), with stricter TypeScript settings.
- **Consequence:** no template boilerplate (sample SVGs, default page) to remove later.

### D-02 · Dependency versions pinned exactly
- **Reason:** reproducible installs for reviewers. Versions were checked against peer-dependency ranges before installing.
- **TypeScript 5.9, not 7.0:** `eslint-config-next@16.5.1` declares `typescript <6.1`, and the official template uses `^5`.
- **ESLint 9.39, not 10:** the official template pins ESLint 10, but the plugins `eslint-config-next` bundles (`eslint-plugin-react`, `-import`, `-jsx-a11y`) only declare support up to ESLint 9, and ESLint 10 removed APIs such plugins use. ESLint 9 gives a clean peer tree (`npm ls` reports no invalid peers).

### D-03 · Environment validated in one pure module
- **Design:** `src/server/env.schema.ts` is pure: explicit input, no `process.env` access, unit-tested. `src/server/env.ts` (marked `server-only`) applies it once per process. `src/instrumentation.ts` runs it on server start and prints which optional features are active, never secret values.
- **Policy:**
  - Malformed values are errors.
  - Missing optional features degrade with a stated reason: admin fails closed; the assistant runs in retrieval-only mode; the QR base URL is null in production.
  - `APP_BASE_URL` is the only source for absolute public URLs; the Host header is never trusted.
- **Observed behaviour:** with a malformed value, Next.js logs the exact problem and answers every request with HTTP 500, but the process keeps running. We do not force `process.exit`, because that is unsafe on serverless hosts. The app therefore never serves pages under invalid configuration.

### D-04 · Typed routes
- **Reason:** `typedRoutes: true` makes a mistyped internal link a compile error instead of a dead link at runtime.

### D-05 · Baseline security headers now, CSP later
- **Now:** `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `X-Powered-By` removed (tested end to end).
- **Later:** a Content-Security-Policy is added in the hardening phase, once the map tile and font origins are final, so it is written once and correctly.

### D-06 · Tests against the production build
- **Design:** Playwright runs against `next build && next start`, not the dev server, on a desktop and a mobile (Pixel 7) project, with axe accessibility checks. This tests what is actually deployed.

### D-07 · Pages read data per request via `connection()`
- **Design:** `getDb()` awaits `connection()` (Next.js 16 removed the `dynamic` segment option). Every page that reads records therefore renders per request.
- **Reason:** admin edits must appear immediately on public pages; a small dataset doesn't need caching. The build also never needs a database.
- **Trade-off:** no static caching of data pages. Acceptable at this scale; revisit with `use cache` if traffic required it.

### D-08 · Data layer: explicit dependencies, integrity in two places
- **Repositories** are plain functions that take the database as their first argument (`listProjects(db, filters)`). They are trivial to test against a real temporary database and have no hidden globals.
- **Connection** has two entry points: `connection.ts` (pure factory, used by CLI scripts and tests) and `db/index.ts` (`server-only`, reads validated env, one instance per process).
- **Validation** happens twice by design. Zod schemas validate input at the boundary with friendly messages. SQLite CHECK constraints and foreign keys guard enums, coordinate ranges and relationships, so even a buggy caller cannot store invalid data. Verified: libSQL enforces foreign keys by default.
- **Dates:** calendar dates (planting, observation) are `YYYY-MM-DD` text to avoid timezone drift; instants are millisecond timestamps.
- **IDs:** internal UUIDs; public, stable, non-sequential identifiers for URLs (`slug`, `EGX-T-XXXXXX` Crockford base32).
- **Deviation from blueprint:** `zone` and `image` were dropped from Project (no feature uses them), and `isIllustrative` per row was replaced by a consistent UI provenance system.

### D-09 · Seed data is validated, transactional and tested for coherence
- **Validation:** the seed passes through the same Zod schemas as admin input.
- **Atomicity:** it replaces all data in one transaction.
- **Coherence:** `seed-data.test.ts` enforces the story rules: planned projects have no trees; trees lie within 5 km of their project and in the same region; histories start at planting, are chronological and end in the tree's current status; status changes match observations; a lost tree never recovers.
- **Commands:** `db:setup` is idempotent and non-destructive (it runs before `npm run dev`); `db:reset` is the explicit destructive reset.

### D-10 · Country outline: Natural Earth 1:50m, simplified, rendered as server SVG
- **Data:** the 1:110m outline (59 vertices) looked blocky at hero size. The 1:50m outline (302 vertices) was simplified with Ramer–Douglas–Peucker at 0.02° to 117 vertices, 2.3 KB committed (`src/config/ethiopia-outline.json`). The extraction script is committed for reproducibility. Natural Earth is public domain; credited in the footer and About page.
- **Rendering:** plain server-rendered SVG with a unit-tested equirectangular projection; no map library and no client JavaScript for this element.

### D-11 · Design system: "field register"
- **Tokens:** defined once in `globals.css` (`@theme`): warm paper surfaces, green-black ink, one moss accent, sparing ochre, status hues. Every text/background pairing and control border is contrast-tested (`src/design/tokens.test.ts` reads the CSS, so changing a token re-runs the check).
- **Type:** Newsreader (display), Hanken Grotesk (interface/body), IBM Plex Mono (IDs, coordinates, eyebrows: the specimen-tag motif). Self-hosted via `next/font`.
- **Status:** never colour alone. Badges have an icon and a label; map points also differ by shape (planned projects are hollow).
- **Provenance:** one dashed "specimen tag" component family (`IllustrativeTag`, `ApproxCoordinates`, `FictionalName`).
- **Change from plan:** the plan proposed a one-time dismissible banner. A persistent, slim "Prototype notice" strip is used instead, because the notice applies to every page, needs no client state or cookies, and cannot flicker. It is an `aside` landmark so screen-reader users reach it.

### D-12 · Test databases on Windows
- **Problem:** `@libsql/client` keeps the database file handle open after `close()` on Windows until the process exits (verified: still locked after 2 s). Tests therefore cannot delete their own database file.
- **Design:** each test file creates a uniquely named database in `data/.test/` (gitignored), and Vitest's global setup clears that folder at the start of each run. The previous run's handles have been released by then.
- **E2E:** Playwright uses its own `data/e2e.db`, reset to the sample data before the server starts, so tests never touch the development database.
