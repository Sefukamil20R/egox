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

This repository is being prepared for implementation. The actual framework, dependencies, persistence provider, and run commands must be confirmed from the repository before setup instructions are finalized.

## Getting started

Once the application scaffold is in place:

1. Clone the repository.
2. Install dependencies using the package manager indicated by the committed lockfile.
3. Copy `.env.example` to `.env.local` (if the project uses environment variables).
4. Configure only the services you intend to use.
5. Run the development command documented by the application package scripts.

Do not guess commands or environment variables; update this section after verifying the actual implementation.

## Environment variables

The application may use server-side Gemini configuration:

```env
GEMINI_API_KEY=
GEMINI_MODEL=
```

These are placeholders only. The API key must remain server-side and must never be committed. The app should remain usable in a clearly labelled fallback mode when Gemini is not configured.

Add database and public base URL variables here only after the chosen persistence and deployment strategy is implemented. Keep `.env.example` free of real credentials.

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
