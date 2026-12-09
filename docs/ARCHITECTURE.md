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
