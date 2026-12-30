# Planty

Plant care that pays attention to your plant, your home and the weather.

**Status: Day 5 of 7.** Accounts, plants, care tasks, weather, photo identification, Dr. Planty, care guides, plant suggestions, reminders, the plant journal, collections, the Light Meter and Care Share work. The community is not built yet. See [docs/DEVLOG.md](docs/DEVLOG.md).

## Try it in the browser (GitHub Codespaces)

Open [this link](https://codespaces.new/svgJK/Planty/tree/claude/day-5-reminders-journal-share) while signed in to GitHub and create the codespace. The first start takes several minutes. When the terminal says Planty is running, open the address it prints. The port is private, so only your GitHub account can reach it. This is a test copy: stop the codespace when you are done.

## Run it locally

Needs Node 22+, pnpm 10 and PostgreSQL 16 (15 is the minimum).

```bash
pnpm install
cp .env.example .env         # set DATABASE_URL and BETTER_AUTH_SECRET
docker compose up -d         # optional: local PostgreSQL
pnpm db:migrate              # also loads the plant catalogue
pnpm dev                     # http://localhost:3000
```

## Reminders

Reminders appear in the app when someone opens it. To send push notifications on time, run `pnpm worker` beside the web server with the `VAPID_` settings from `.env.example` filled in.

## Checks

```bash
pnpm lint && pnpm typecheck
pnpm test                    # needs a migrated database; each DB test rolls back
pnpm test:live               # calls the real Open-Meteo, Pl@ntNet and Gemini
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e                # phone, tablet and desktop sizes
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [External services](docs/EXTERNAL_SERVICES.md)
- [Roadmap](docs/ROADMAP.md)
- [Development log](docs/DEVLOG.md)
