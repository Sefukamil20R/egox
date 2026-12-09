# E-GOX — Ethiopia Green Opportunity Exchange

A web-first climate platform for discovering environmental initiatives, exploring projects, learning about environmental action, and following illustrative contributions.

> **Sample data:** all project, tree, contributor, monitoring and location records are illustrative sample data. They are not official, independently verified, or evidence of real-world environmental impact, and E-GOX is not an official institutional platform.

## Product capabilities

- responsive public website;
- AI climate assistant grounded in a clearly identified sample knowledge base, with source labels and honest unknown-answer behavior;
- digital tree identity with scannable QR profile;
- interactive map of illustrative environmental projects across Ethiopia;
- management dashboard for creating/editing sample project/tree records and updating status.

## Project status

Phase 1 (toolchain) is complete: the application shell builds and runs, with automated checks in place.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Zod · Vitest · Playwright.

## Getting started

Requires Node.js 22.12 or newer (developed on Node 24) and npm.

```bash
npm install
cp .env.example .env.local   # optional: every variable has a safe default or degrades gracefully
npm run dev                  # http://localhost:3000
```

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

## Environment variables

All variables are documented in [`.env.example`](.env.example), which contains placeholders only. They are validated in one server-only module (`src/server/env.schema.ts`).

| Variable | Default / behaviour when unset |
|---|---|
| `APP_BASE_URL` | `http://localhost:3000` in development; **required in production**. It is the only source for QR and canonical URLs: the request Host header is never used. Set it to your LAN address to scan QR codes with a phone. |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | Local file `file:./data/egox.db`; the token is only for a hosted libSQL database |
| `ADMIN_PASSCODE`, `SESSION_SECRET` | Admin disabled (fails closed). It needs a passcode of 12+ characters and a secret of 32+ characters. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Assistant runs in labelled retrieval-only mode (no AI generation) |
| `TRUST_PROXY` | `false`: proxy IP headers are ignored |
| `MAP_TILE_URL` | OpenStreetMap standard tiles |

Secrets stay server-side and must never be committed.

## Data and trust

- Sample projects and tree records must be labelled illustrative.
- Contributors must be fictional.
- Coordinates must be described as approximate sample locations.
- Monitoring events are sample history, not verified field observations.
- Do not invent source citations, impact claims, or institutional endorsements.
- Assistant responses should cite the curated sample knowledge base and acknowledge insufficient context.

## Development and verification

Before each release, verify:
- lint;
- typecheck;
- tests;
- production build;
- responsive public journeys;
- project/map/tree consistency;
- QR destination;
- assistant sources and fallback/error handling;
- admin create/edit/status persistence.
