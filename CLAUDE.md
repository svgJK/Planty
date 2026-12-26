# Planty

A 7-day build of a plant-care app. One project day is one real calendar day; Day 1 was 26 December 2026.

Before working, read `docs/DEVLOG.md` (where things stand), `docs/ROADMAP.md` (what is next) and `docs/REQUIREMENTS.md` (the brief, item by item).

## Rules from the brief

- No mockups, dead buttons, fake data or faked AI and integrations. Say "not built" or "not configured" instead.
- A feature is VERIFIED only after a successful test. Labels: NOT STARTED, IN PROGRESS, IMPLEMENTED, TESTING, VERIFIED, BLOCKED.
- Each day ends with a progress report in `docs/DEVLOG.md`.
- Every server function scopes data to the signed-in user. Plant access goes through `src/server/access.ts`.
- This repository is public. Never commit a key or `.env`.

## Checks

`pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e` (tests need a migrated database).
