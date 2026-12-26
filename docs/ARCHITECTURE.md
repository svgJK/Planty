# Architecture

## Shape

One TypeScript application, one database, one background worker.

```
Browser (responsive PWA)
   │
Next.js 16 ── pages, server actions, route handlers
   │              │
   │              └── provider adapters ── Pl@ntNet · Claude · Open-Meteo · SMTP · Web Push
PostgreSQL 16 ◄── worker (Day 5: daily task generation, notifications)
```

| Concern | Choice | Why |
|---|---|---|
| Web app and API | Next.js 16, React 19 | One codebase for desktop, tablet and phone |
| Database | PostgreSQL 16, Drizzle ORM, SQL migrations | Constraints enforce ownership in the database itself |
| Accounts | Better Auth, email and password (Day 2) | Sessions and password reset without hand-written crypto |
| Validation | Zod at every input boundary | |
| Jobs | pg-boss (Day 5) | Uses PostgreSQL, so no extra server |
| Images | Storage adapter: local disk, S3-compatible optional (Day 2) | |
| Styling | Tailwind 4 with design tokens | |
| Tests | Vitest, Playwright | |

A native app was not chosen: the brief asks for desktop, tablet and phone, which one web app covers. The cost is light measurement (see below).

## Code layout

```
src/app/          routes and pages
src/components/   shell (navigation) and ui
src/db/           schema and connection
src/lib/          environment and, later, domain logic (pure, unit-tested)
drizzle/          migrations
```

## Access control

Every query is scoped to the signed-in user on the server. Sharing goes through one path: collections.

| Role | Read | Complete tasks, journal, soil reports | Edit plant, photos, schedule | Delete, share |
|---|---|---|---|---|
| Owner | yes | yes | yes | yes |
| Editor | yes | yes | yes | no |
| Caretaker | yes | yes | no | no |
| Viewer | yes | no | no | no |

Sharing one plant is a collection holding one plant. Sharing everything is a collection with `includes_all_plants`. The role checks are built with plant management (Day 2) and Care Share (Day 5); today only the database constraints exist.

## Watering advice (design, built on Day 3)

There is no fixed interval per plant. The engine estimates **when to check the soil**:

```
days = species dry-down time
       × pot size × pot material × soil × drainage
       × light × temperature × humidity × season or weather
       × personal adjustment (0.5 to 2, learned from postpones and soil reports)
```

- A missing input counts as 1 (no effect), and the screen says which inputs are missing.
- Outdoor plants are deferred after enough rain.
- Reporting wet soil lengthens the estimate; dry soil shortens it.
- Wording is always "check the soil", never an order to water.
- The factor values are horticultural rules of thumb, not measured science. They will be documented and tested.

## Uncertainty rules

- Identification shows confidence and alternatives. It never picks silently.
- Diagnosis lists possible conditions with low, medium or high confidence, and says when to ask an expert.
- A missing API key shows "not configured". No result is ever invented.

## Light Meter

Mainstream browsers do not expose the light sensor by default, so **most users will get no lux reading**. The order of preference is:

1. A real sensor reading, where the browser offers it.
2. A camera-based estimate, labelled as an estimate, with no lux figure.
3. A guided manual assessment.

The database rejects a lux value from anything but a sensor. A native Android app would be needed for dependable lux readings, and that is out of scope this week.

## Deployment (Day 7)

A Node container, a worker, PostgreSQL and persistent image storage. Web push and camera access need HTTPS.
