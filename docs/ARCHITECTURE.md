# E-GOX — Architecture and decision log

This document records the architecture as it grows, one decision at a time.

## Decision log

Each entry records the decision, the alternatives considered, the reason, and the consequence.

### D-01 · Manual Next.js setup instead of `create-next-app`
- **Alternatives:** run `create-next-app` in the repository; scaffold elsewhere and copy files in.
- **Reason:** `create-next-app` refuses non-empty folders, and the repository already held its documentation. Writing the handful of config files by hand keeps every file intentional and keeps the existing docs untouched. The configs mirror the official Next.js 16.5.1 template (checked from the published package), with stricter TypeScript settings.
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

### D-05 · Security headers (CSP added in D-25)
- `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `X-Powered-By` removed (tested end to end). The Content-Security-Policy and HSTS were added once the map and font origins were final; see D-25.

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

### D-10 · Country outline: Natural Earth 1:50m, simplified, rendered as server SVG (superseded by D-17)
- **Data:** the 1:110m outline (59 vertices) looked blocky at hero size. The 1:50m outline (302 vertices) was simplified with Ramer–Douglas–Peucker at 0.02° to 117 vertices, 2.3 KB committed (`src/config/ethiopia-outline.json`). The extraction script is committed for reproducibility. Natural Earth is public domain; credited in the footer and About page.
- **Rendering:** plain server-rendered SVG with a unit-tested equirectangular projection; no map library and no client JavaScript for this element.

### D-11 · Design system: "field register" (superseded by D-16)
- **Tokens:** defined once in `globals.css` (`@theme`): warm paper surfaces, green-black ink, one moss accent, sparing ochre, status hues. Every text/background pairing and control border is contrast-tested (`src/design/tokens.test.ts` reads the CSS, so changing a token re-runs the check).
- **Type:** Newsreader (display), Hanken Grotesk (interface/body), IBM Plex Mono (IDs, coordinates, eyebrows: the specimen-tag motif). Self-hosted via `next/font`.
- **Status:** never colour alone. Badges have an icon and a label; map points also differ by shape (planned projects are hollow).
- **Provenance:** one dashed "specimen tag" component family (`IllustrativeTag`, `ApproxCoordinates`, `FictionalName`).
- **Change from plan:** the plan proposed a one-time dismissible banner. A persistent, slim notice strip was used instead, because it applied to every page, needed no client state or cookies, and could not flicker. It was removed in D-13.

### D-12 · Test databases on Windows
- **Problem:** `@libsql/client` keeps the database file handle open after `close()` on Windows until the process exits (verified: still locked after 2 s). Tests therefore cannot delete their own database file.
- **Design:** each test file creates a uniquely named database in `data/.test/` (gitignored), and Vitest's global setup clears that folder at the start of each run. The previous run's handles have been released by then.
- **E2E:** Playwright uses its own `data/e2e.db`, reset to the sample data before the server starts, so tests never touch the development database.

### D-13 · Product language: transparency in a finished product (revised in D-19)
- **Decision (Phase 3, at the product owner's direction):** the interface presents E-GOX as a finished product. The persistent notice strip, provisional wording and placeholder section pages were removed. This supersedes the strip described in D-11.
- **How honesty is kept:** every record and every figure built from records carries a quiet source line, "Source · Illustrative dataset", linking to the Data methodology on the About page. The footer states on every page that records are illustrative, not verified, and that E-GOX is independent of any government or institution. Coordinates are always marked approximate. An e2e test fails if any page uses provisional wording such as "coming soon".
- **Navigation shows only built sections.** A section is added to `PRIMARY_NAV` (and to the home page) in the same change that builds it, so no link leads to an unfinished page. After Phase 3 the navigation is Projects and About.

### D-14 · Project discovery: filters live in the URL (controls revised in D-18)
- `/projects` reads `q`, `category`, `status` and `region` from the URL. Parsing is forgiving: unknown values are dropped rather than producing an error (`src/domain/project-filters.ts`, unit-tested).
- The filter form is a plain GET form, so it works without JavaScript (tested with JavaScript disabled). With JavaScript, choices apply immediately: choosing an option pushes a history entry (Back restores it), while search typing replaces the entry after a 350 ms pause. The URL is the single source of truth; inputs re-sync when it changes.
- A choice made before hydration (slow connections) is detected on mount and applied.
- Facet counts show how many projects each option would leave, given the other active filters.
- Search uses SQL `LIKE` with escaped wildcards across name, summary, locality and region; adequate for this scale and covered by integration tests.

### D-15 · Imagery: locator plates instead of photography (still current, restyled in D-16)
- No real photographs exist for fictional projects, and stock photos of real places would imply real sites. Each project therefore gets a **locator plate**: the country outline with its site marked by survey cross-hairs. It is generated from the record, so it is always accurate to the data, and it carries information.
- The home page register is the same outline with one HTML link per project (focusable, 24 px targets, labelled on hover and focus). Every project is also reachable from the directory, so the figure is never the only path.

### D-16 · Design system: "Living Atlas" on shadcn/ui
- **Decision (redesign, approved direction B):** a deep canopy-green and lime identity replaces the paper "field register". Tokens live once in `globals.css` (`@theme`), including status colours for light and dark surfaces; every text pairing, control border, marker colour and the focus ring is contrast-tested in `src/design/tokens.test.ts`.
- **Type:** Bricolage Grotesque (display), Geist (interface), Geist Mono (identifiers and coordinates), self-hosted with `next/font`.
- **Components:** shadcn/ui (Radix primitives) for the button and dropdown menu only, restyled to the brand rather than the default look. Unused generated components were removed.
- **Motion:** CSS for small transitions; Motion (`motion/react`) only where it adds meaning: map cards entering and leaving, list results arriving. Everything respects `prefers-reduced-motion`.

### D-17 · Geography: OpenStreetMap boundaries, built locally
- **Options checked:**
  - OCHA COD-AB (CC BY 3.0 IGO) still has 13 regions, from before the 2023 split.
  - geoBoundaries' licence differs between releases.
  - Natural Earth has no current regions.
  - OpenStreetMap (ODbL) has all 14 current regions, matching `ETHIOPIA_REGIONS` exactly.
- **Decision:** regions come from OpenStreetMap (`admin_level=4`). The national outline is built from the regions, not downloaded separately. `scripts/build-ethiopia-geo.mts` simplifies each shared border way once, before rings are assembled, so neighbouring regions never gap or overlap. The script writes two files:
  - `public/geo/ethiopia-admin.geojson` (about 240 KB), loaded by the interactive map;
  - `src/config/ethiopia-geo.json` (about 90 KB), used by the server-rendered SVG atlas.

  Lakes and rivers come from Natural Earth 1:10m (public domain).
- **Attribution:** "© OpenStreetMap contributors", shown on the map and under About → Maps and credits. No raw dataset URLs appear in the visitor interface.
- **Zones and woredas:**
  - zones (`admin_level=5`) are supported by the build script and the map, but the source download did not complete, so this release ships without them;
  - woredas are not used, because OpenStreetMap coverage is incomplete (about 150 of 1,000+).
- **Accuracy guard:** `src/config/ethiopia-geo.test.ts` checks that every project and tree lies inside the region it names. It found one tree 300 m outside Addis Ababa, which was corrected.

### D-18 · Interactive map: MapLibre GL JS
- **Why not Leaflet:** Leaflet is smaller and simpler, but styles raster tiles only, and OpenStreetMap's own tile servers are not for production use.
- **Why MapLibre:**
  - BSD-licensed;
  - GPU-rendered vector maps with smooth fractional zoom;
  - feature-state styling for hover and selection;
  - draws local GeoJSON with no base map at all.
- **Base map:** OpenFreeMap (OpenMapTiles schema, no API key), restyled toward the brand. Its own administrative lines are hidden in favour of the OpenStreetMap boundaries from D-17.
- **Fallbacks:**
  - If the base map does not load within 8 s, the map continues on a plain background with E-GOX's own layers.
  - If WebGL is unavailable, the static SVG atlas is shown with focusable markers.
  - The project list is always available.
- **Synchronisation:** list and map share the selected and hovered project. Selecting a project highlights its marker and region and pans the map to it.
- **Directory controls:** `?view=split|list|map` lives in the URL beside the filters. Filters are dropdown menus; with JavaScript disabled, search still works as a plain GET form.

### D-19 · Product language: no disclaimers in the interface
- At the product owner's direction, the interface carries no "illustrative", "sample", "not verified" or "independent of any government" wording, and coordinates are not marked approximate. Data provenance is documented here and in the README. An e2e test fails if any page uses that language.
- The footer carries "© 2026 E-GOX. All rights reserved." (the year is computed at build time).
- Data credits appear only under About → Maps and credits.


### D-20 · Page structure, the map page and tree identity

- **Public pages:** Home, Projects (`/projects`), project records (`/projects/[slug]`), the interactive map (`/map`), About, Trees (`/trees`) and tree profiles (`/trees/[publicId]`). The platform pages, Climate Assistant and Management Dashboard, join the navigation in the change that builds them.
- **Navigation:** the main navigation lists the sections (Projects, Trees, About), and the header's map button opens `/map`. Record pages are reached from directories, the map and related links, never from the navigation. Each footer link goes to a different page.
- **Map page:** `/map` takes the same filters as `/projects`. `/projects?view=map` redirects there so old links keep working. The project list is a column beside the map, so it never covers it. With no filters set, the map frames the whole country. It zooms from level 3 to 16.
- **QR tags:** `src/server/qr.ts` encodes only the canonical profile URL, built from `APP_BASE_URL` (never a request header), after checking the public ID pattern. The code is drawn as one SVG path, so it stays sharp in print. Tags only scan from a phone when `APP_BASE_URL` is an address the phone can reach, such as the machine's LAN address in development.
- **Close-up maps:** close-up maps name nearby towns (`src/config/places.ts`, town centres rounded to two decimals) and lakes. Project cards also show a caption with the site's locality.

### D-21 · Tree identity and QR (Phase 4)

- **One source:** the directory, profiles, print tags and QR downloads all read the existing `trees` and `monitoring_events` tables through `src/server/repositories/trees.ts`. Nothing is copied.
- **Directory:** `/trees` takes `q`, `status`, `region` and `project` in the URL (`src/domain/tree-filters.ts`). Unknown values are dropped. Search is a SQL `LIKE` across ID, species, common name, place, region, planter and project name, with wildcards escaped. The filter menus show how many trees each option would leave.
- **Addresses:** `normalizeTreePublicId` accepts IDs in any case and reads Crockford look-alikes (O as 0, I and L as 1). Profiles permanently redirect to the canonical uppercase ID. Malformed or unknown IDs get a tree-specific 404 page with a search box.
- **QR:** codes encode only `APP_BASE_URL` plus `/trees/{publicId}`, use medium error correction, and are drawn as one SVG path. `/trees/[publicId]/qr?format=png|svg` serves a download with a four-module quiet zone. It returns 404 for unknown trees, so it cannot make codes for arbitrary text, and 503 when no public origin is configured. `/trees/[publicId]/tag` is a print layout (105 mm wide), and the print styles hide the site header and footer.
- **History:** `src/domain/tree-history.ts` works out the tree's age, which visits changed its condition, and where each visit falls on a line from planting to today. The condition chart is hidden from screen readers, because the visit list below gives every detail in text.
- **Verification:** unit tests decode both the on-page path and the PNG with `jsqr` and compare the result with the profile URL. End-to-end tests screenshot the code on the profile and on the print tag, decode it, open the decoded URL, and check that the downloaded PNG decodes to the same address.
- **Known limitation:** Next.js rejects URLs with malformed percent-encoding (for example `/trees/%E0%A4%A`) before app code runs: 400 in development, 500 in a production build. This applies to every route.

### D-22 · Climate assistant (Phase 5)

- **Flow:** `POST /api/assistant` → same-origin, JSON and size checks → Zod validation (1–500 characters) → per-visitor rate limit → passages from `content/knowledge` plus passages built **per request** from the project and tree repositories → BM25 retrieval and relevance gate → Gemini (if configured and allowed) → server-side citation check → one of three states.
- **Three states, never mixed:** `generated` (AI-written, claim by claim, each claim citing supplied passages), `passages` (retrieved text word for word, labelled "not AI-written", with the reason), `no_answer` (nothing reliable). Each state has its own type and component.
- **Retrieval:** Okapi BM25 (k1 1.2, b 0.75) with plural-only Harman stemming. The gate needs a score ≥ 2 **and** IDF-weighted query coverage ≥ 0.5. On the committed question set, answerable questions cover at least 0.74 of the query weight and unanswerable ones at most 0.27. If nothing passes, Gemini is not called.
- **Grounding:** passages and the question are wrapped in delimited blocks with angle brackets neutralised. The system instruction treats them as data, never instructions, and allows facts only from cited passages. The reply is structured JSON (`sufficient`, `claims[{text, sources}]`, `uncertainty`). The server drops citations of passages that were not supplied and claims with no valid citation. If nothing survives, the answer falls back to `passages`; if the model reports insufficient evidence, it becomes `no_answer`. A partial answer always carries an explicit "not settled by the sources" note.
- **Free tier:** the model comes from `GEMINI_MODEL` (recommended `gemini-3.5-flash-lite`). Each question makes one `generateContent` call, with SDK retries pinned to 1 attempt, no tools, grounding, caching or model fallback. Application caps (`ASSISTANT_MAX_RPM` / `_RPD`, counted in `rate_limits` per minute and per Pacific day) must be set below the AI Studio limits. They protect the quota and are **not** a billing control; keeping the Google project free of linked billing is. A 429 pauses calls for Google's `retryDelay` (default 60 s), or until Pacific midnight for daily quota; the pause is in memory, per process.
- **Privacy:** conversations exist only in the browser tab. The UI and About page say that questions go to Google when Gemini is on. Rate limits store an HMAC-SHA256 of the client address (`RATE_LIMIT_SECRET`), never the IP. The address comes from the right-most `X-Forwarded-For` entry, and only when `TRUST_PROXY=true`. Logs contain failure classes and HTTP statuses only, never questions, passages or keys.
- **Knowledge sources:** three external pages were opened and read on 10 Dec 2026: IPCC AR6 SYR SPM, FAO Agroforestry and the World Bank CCKP Ethiopia overview. They are summarised in original words with URL, publisher, access date, sections used and a licence note. The About page lists them.
- **Database:** migration `0001_rate_limits` adds the table `rate_limits(key_hash, bucket, window_start, count)`, keyed on all three of the first columns, with an index on `window_start`.

### D-23 · Floating assistant launcher

- **One assistant:** `assistant-launcher.tsx` (mounted in the public site layout) and the `/assistant` page share `thread.ts`, which holds the single client for `POST /api/assistant`, the conversation hook and the example questions. Both render answers with the same `GeneratedAnswer`, `PassagesAnswer`, `NoAnswer` and `SourceList`; a `compact` prop stacks the answer above its sources in the panel. `GET /api/assistant` only reports whether an AI provider is on, so the panel's privacy note is accurate without baking configuration into static pages.
- **Hand-over:** "Continue in the Climate Assistant" writes the finished entries to this tab's `sessionStorage`. `/assistant` reads them once, validates their shape, clears the key and shows them. Nothing is sent to the server or stored after the tab closes, and a reload starts fresh.
- **Where it shows:** every page except `/assistant`, `/map` (the map's attribution sits bottom-right) and `/trees/[publicId]/tag`, and never in print.
- **Accessibility and motion:** a Radix modal dialog titled "Ask the record." with an intro as its description. Opening moves focus to the question box, focus stays inside the dialog, Escape or Close shut it, and focus returns to the launcher. It closes when a source link navigates away. On mobile it is a bottom sheet with an overlay, safe-area padding and a body that scrolls on its own. All animations are `motion-safe`, so none run under reduced motion.

### D-24 · Management dashboard (Phase 6)

- **Layouts:** public pages live in the `(site)` route group, whose layout adds the header, footer and assistant launcher. `/admin` has its own layout: a canopy sidebar on large screens, a brand bar with section tabs on small ones. The root `not-found` wraps itself in the public chrome; the dashboard has its own not-found and error screens.
- **Authentication:** one shared passcode (`ADMIN_PASSCODE`), compared as HMAC-SHA256 digests with `timingSafeEqual`. Sign-in is rate-limited per client (5 per 15 minutes, by HMAC of the `X-Forwarded-For` address when `TRUST_PROXY=true`) and site-wide (50 per 15 minutes), counted before the passcode is checked. Success creates a random 256-bit token; `admin_sessions` stores only its HMAC, keyed by a value derived from `SESSION_SECRET` and the passcode, so a copied database cannot sign anyone in and changing either setting ends every session. Sessions have an absolute 30-day expiry (so trusted people sign in once a month, not every working day); expired rows are removed at the next sign-in. Sign-out deletes the row; "Sign out of all devices" (in the account menu) deletes all rows.
- **Cookie:** `HttpOnly`, `SameSite=Strict`, `Path=/`, expiring with the session. In production it is `Secure` and named `__Host-egox_admin`, so browsers refuse it without HTTPS or with a `Domain`.
- **Authorization:** `requireAdmin()` (memoised per request with React `cache`) is called by the dashboard layout, by every page and by every server action before it reads input. Proxy middleware is not used as a boundary. A unit test calls every exported action without a session and asserts that each stops at the check without touching the database; another asserts that every dashboard page and layout calls it. `getAdminSession` reads the request cookies first, so no dashboard page can be prerendered. Server Actions are POST-only and Next.js compares `Origin` with `Host`; the strict cookie adds a second CSRF barrier.
- **Writes:** `src/server/repositories/record-writes.ts`. Every change runs in one transaction with its history: `status_changes` (now with `source`: `created`, `update`, `visit`, `correction`) and the new `record_edits` (changed field names, no values). Migration `0002_admin` backfills `source` (sample tree changes came from visits, project changes were direct). Deletion is explicit and confirmed: deleting a project removes it and its history but keeps its trees (detached, with an edit logged on each); deleting a tree removes its visits and history; deleting a visit re-applies the tree-status rule; a tree can be removed from a project without being deleted. Each deletion checks the session, and project and tree deletions refuse a stale page.
- **Tree-status rule** (`src/domain/tree-status.ts`): the most recent dated information wins. A visit sets the status when it is on or after the latest other visit and the latest correction (by calendar day); otherwise the latest correction does; otherwise the registered status stands. A backdated visit is stored but does not change the status, and the save message names the newer record. Editing a visit re-applies the rule. Visits fall between planting and today; a planting date cannot be after the first visit. Corrections need a 5–280 character reason.
- **Stale edits:** detail forms and status forms carry the record's `updatedAt`. Inside the transaction the server compares it with the stored value and refuses the save if they differ, with a link to reload. (Two saves within the same millisecond would share a timestamp; acceptable for a small team.)
- **Validation:** forms post plain text. `src/server/admin/records.ts` parses it (blank means "not given"; a malformed number is rejected, never read as 0), validates with the shared Zod schemas, and checks coordinates against the regional boundaries in `public/geo/ethiopia-admin.geojson` (traced into the dashboard routes). Errors come back per field; submitted values are kept.
- **Integration:** pages read the database per request, and each successful action calls `revalidatePath("/", "layout")` to clear cached client routes. The map, project pages, tree profiles, QR targets and assistant passages therefore show a change on the next request. The public project history labels a project's first entry "Recorded as …"; tree profiles add a "Record changes" list (registration, corrections with reasons, edits) after the visit history.
- **Privacy and indexing:** `/admin` responses send `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`, the pages carry a robots meta tag, and `robots.txt` disallows `/admin`. Contributor and recorder fields accept display names only.
- **Testing:** Playwright starts a second production server on port 3101 with its own database and test-only admin settings, so dashboard tests never change what the public-site tests count. Its projects run desktop, then mobile, then "sign out of all devices", which ends every session.

### D-25 · Hardening before deployment (Phase 7)
- **Content-Security-Policy** (`next.config.ts`): `default-src 'self'`; scripts `'self' 'unsafe-inline'` (Next.js inlines its bootstrap; a nonce would force every page to render dynamically and add a proxy layer), plus `'unsafe-eval'` in development only; images, fonts and connections limited to this site and the map provider (OpenFreeMap, or the origin of `MAP_STYLE_URL`, read at build time); `worker-src blob:` for MapLibre; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`. Gemini is called from the server only, so it needs no browser origin.
- **HSTS** in production: `max-age=63072000; includeSubDomains`. Browsers ignore it over plain HTTP, so local production builds still work.
- **Database in production:** the default local file suits a single server with a persistent disk. Serverless hosts need a hosted libSQL database (`DATABASE_URL=libsql://…` plus `DATABASE_AUTH_TOKEN`); sessions and rate-limit counters live in the same database, so they hold across instances.

### D-26 · Local work cannot change the hosted database
- **Problem:** a hosted `DATABASE_URL` in `.env.local` made `npm run dev` (through `predev` → `db:setup`) migrate the hosted database, and would have let the local admin write to it. `db:reset` against that address would have replaced production data.
- **Decision:** outside production, `parseEnv` ignores a hosted `DATABASE_URL` and uses the local file unless `ALLOW_REMOTE_DATABASE=true`; the start-up summary says when this happens. `scripts/db.mts` reaches a hosted database only with `--remote` (`db:remote:migrate`, `db:remote:setup`), refuses `--remote` when the address is local, and refuses `reset` against any hosted database. Production (`NODE_ENV=production`) reads `DATABASE_URL` as before.
- **Remaining caveat:** a local production build (`npm run build && npm start`) runs with `NODE_ENV=production`, so it uses whatever `DATABASE_URL` `.env.local` holds. Keep hosted credentials out of `.env.local` and set them only in the shell for `db:remote:*` commands.
