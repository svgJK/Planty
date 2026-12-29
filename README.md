# Planty

Plant care that pays attention to your plant, your home and the weather.

**Status: Day 3 of 7.** Accounts, rooms, plants, photos, a 16-plant catalogue, care tasks, watering estimates, weather and photo identification work. Dr. Planty, guides, notifications, sharing and the community are not built yet. See [docs/DEVLOG.md](docs/DEVLOG.md).

## Run it locally

Needs Node 22+, pnpm 10 and PostgreSQL 16 (15 is the minimum).

```bash
pnpm install
cp .env.example .env         # set DATABASE_URL and BETTER_AUTH_SECRET
docker compose up -d         # optional: local PostgreSQL
pnpm db:migrate              # also loads the plant catalogue
pnpm dev                     # http://localhost:3000
```

## Checks

```bash
pnpm lint && pnpm typecheck
pnpm test                    # needs a migrated database; each DB test rolls back
pnpm test:live               # calls the real Open-Meteo and Pl@ntNet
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
