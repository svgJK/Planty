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
| Accounts | Better Auth, email and password | Sessions and password reset without hand-written crypto |
| Validation | Zod at every input boundary | |
| Jobs | pg-boss (Day 5) | Uses PostgreSQL, so no extra server |
| Images | sharp, stored on local disk (S3-compatible storage is not built) | Uploads are re-encoded, which strips location data |
| Styling | Tailwind 4 with design tokens | |
| Tests | Vitest, Playwright | |

A native app was not chosen: the brief asks for desktop, tablet and phone, which one web app covers. The cost is light measurement (see below).

## Code layout

```
src/app/          routes and pages
src/components/   shell, ui, forms and plant cards
src/server/       data access, scoped to the signed-in user
src/db/           schema and connection
src/lib/          environment, validation, units and, later, care logic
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

Sharing one plant is a collection holding one plant. Sharing everything is a collection with `includes_all_plants`. The role check is in `src/server/access.ts` and tested. Invitations and sharing screens arrive with Care Share (Day 5), so nobody can share a plant yet. A plant or photo you may not see is answered "not found".

## Watering advice

There is no fixed interval per plant. The engine estimates **when to check the soil**:

```
days = species dry-down time
       × pot size × pot material × soil × drainage
       × light × temperature × humidity × season or weather
       × personal adjustment (0.5 to 2, learned from soil reports)
```

- A missing input counts as 1 (no effect), and the screen says which inputs are missing.
- Outdoor plants are deferred after enough rain.
- Reporting wet soil lengthens the estimate; dry soil shortens it.
- Wording is always "check the soil", never an order to water.
- The factor values are horticultural rules of thumb, not measured science. They are in `src/lib/care.ts`, with tests.
- Indoor plants use the room's temperature and humidity only. Outdoor plants use the weather.
- Between the tropics there is no winter or summer factor.
- A task overdue by a whole interval is recorded as missed once, and a new one is due today.

## Catalogue interpretation

- Where the source only says to let the soil dry between waterings for a leafy vine, the check is set early (half dry).
- Care level follows the source's maintenance level: low is beginner, medium intermediate, high expert.
- "Non-toxic" is used only where the source tags the plant so. Categories are Planty's own.

## Known gaps

- A photo that was identified but never added to a plant stays stored.
- Tasks for shared plants will join the agenda with Care Share (Day 5).

## Dr. Planty

- With AI ticked, one Gemini request must answer in a fixed JSON shape, which is validated before anything is saved. A bad answer saves nothing.
- Without AI, `src/lib/checklist.ts` applies fixed rules to the ticked signs. It is labelled as not AI and never says "high" confidence. Its rules are common houseplant advice and have not been reviewed by an expert.
- Cases are private to the person who opened them, including cases about shared plants.
- Care guides are static content in `data/guides.json`; the `guides` table is not used.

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

Two things to get right when deploying:

- The app must sit behind a proxy that **overwrites** `X-Forwarded-For`. The sign-in rate limit trusts it, so a client that can set it can avoid the limit.
- `UPLOAD_DIR` must survive restarts. The rate limit is held in memory, so it is per instance.

## Day 5 parts

- **Reminders:** `src/server/notify.ts` writes one notification per task per due date. The web pages call it when opened; `scripts/worker.ts` calls it for everyone every 15 minutes and pushes. `public/sw.js` shows the push.
- **Journal and collections:** `src/server/journal.ts`, `src/server/collections.ts`.
- **Light Meter:** `src/lib/light.ts` holds the bands, the camera estimate and the EXIF reader; it runs in the browser, so the photo is not uploaded.
- **Care Share:** `src/server/sharing.ts` manages invitations and members. `src/server/access.ts` stays the one place that decides what a person may do with a plant. An invitation needs both the link and a matching account email; only a hash of the link is stored, and it lasts 7 days.

