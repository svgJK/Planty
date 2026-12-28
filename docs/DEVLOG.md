# Development log

Labels: NOT STARTED · IN PROGRESS · IMPLEMENTED · TESTING · VERIFIED · BLOCKED

## Day 1: 26 December 2026

### Completed

| Item | Status |
|---|---|
| Repository inspection (held only README and LICENSE) | VERIFIED |
| Architecture, roadmap, external dependency review | IMPLEMENTED (documents) |
| Project setup: Next.js, TypeScript, Tailwind | VERIFIED |
| Database schema and two migrations (33 tables) | VERIFIED on a fresh database |
| Design tokens, fonts, logo, plant tag | VERIFIED |
| Responsive navigation, eight sections | VERIFIED at 375, 820 and 1366px |
| Health check, security headers, environment validation | VERIFIED |
| Local database compose file | IMPLEMENTED, not run |
| CI workflow | VERIFIED: [first run passed](https://github.com/svgJK/Planty/actions/runs/51934859523) |

### Product features

| Feature | Status |
|---|---|
| A. Accounts and onboarding | NOT STARTED (tables only) |
| B. Plant collection | NOT STARTED (tables only) |
| C. Watering reminders | NOT STARTED (designed) |
| D. Care tasks and notifications | NOT STARTED (tables only) |
| E. Dr. Planty | NOT STARTED |
| F. Identification | NOT STARTED |
| G. Community | NOT STARTED |
| H. Care Share | NOT STARTED (ownership constraints tested) |
| I. Journal and organisation | NOT STARTED |
| J. Light Meter | NOT STARTED |
| K. Recommendations | NOT STARTED |
| L. Guides | NOT STARTED |

### Tests

- Lint and type check: pass.
- 28 unit and database tests: pass (ownership rules, data rules, auth table fields, colour contrast, navigation, environment).
- 9 browser tests (3 checks at 3 sizes): pass, with no console errors or failed requests.
- Production build: passes. Dependency audit: no known vulnerabilities.

### Bugs found and fixed

- The plant tag's shadow drew a rectangle around its pointed top.
- A build tool pulled in an esbuild version with a moderate advisory; overridden.
- A lint warning in the PostCSS config.

### Limitations

- Seven of the eight sections are "Not built yet" pages, and Home has no data.
- No service worker yet, so no offline use or push.
- Browser testing used Chromium only, not real devices, Safari or Firefox.

### Remaining and next

Days 2 to 7 in [ROADMAP.md](ROADMAP.md). Tomorrow: accounts, onboarding, access rules, plants, photos and the dashboard.

### Day 1, second pass (finished the morning of 27 December)

A review of the first schema against the brief found real defects. Tests reproduced them before the fix.

Fixed:
- A task or completion could point at another person's plant.
- Watering early could collide with the next task's due date.
- Two pending tasks could pile up on one schedule.
- 23 foreign keys had no index.
- Deleting an account failed once posts had photos (caught by a new test).

Added: tables for uploaded images, identification results, recovery check-ins and public profiles; a nonce-based content security policy; install icons; accessibility checks; CI actions pinned to current versions.

The migrations were rebuilt from scratch. A database migrated from the first push must be dropped and migrated again.

Tests: 41 unit and database tests and 30 browser checks pass.

## Day 2: 27 December 2026 (finished the morning of 28 December)

### Completed

| Item | Status |
|---|---|
| Register, log in, log out, sign-in rate limit | VERIFIED |
| Password reset by email | VERIFIED against a local test mail server |
| Change password | VERIFIED |
| Onboarding and settings: experience, units, time zone, location, reminder choices | VERIFIED |
| Profile: name, username, bio | VERIFIED |
| Home dashboard from real data | VERIFIED |
| Rooms: add, change, delete | VERIFIED |
| Plants: add, view, edit, delete, search, room filter | VERIFIED |
| Photos: upload, resize, strip metadata, choose cover, remove, private delivery | VERIFIED |
| Access rules: owner, editor, caretaker, viewer | VERIFIED in tests; no sharing screens yet |

The Day 2 goal is met: a user can register, log in and manage plants that stay saved.

### In progress

- Plant profile: care requirements, toxicity and upcoming tasks come with Day 3.
- Search: covers your own plants; the species catalogue comes with Day 3.
- Location and climate: location is saved; weather is not read yet.

### Not started

Care logic and tasks (Day 3), identification (Day 3), Dr. Planty, guides and recommendations (Day 4), light, journal, Care Share and notifications (Day 5), community (Day 6).

### Bugs found and fixed

- Finishing onboarding crashed: the reminder types were read from the wrong place.
- Database tests failed after browser tests because they counted every user's rows.
- The "Use my current location" button was far from the coordinate fields.
- Two accessibility checks failed now and then: one measured a colour mid-fade, one ran in the few milliseconds Next.js leaves a page without a title. The tests now wait for both.

### Tests

- Lint and type check: pass.
- 57 unit and database tests: pass.
- 38 browser checks: pass, 4 skipped on purpose (password reset and the settings buttons run at desktop size only).
- Production build passes. Dependency audit: no known vulnerabilities.
- CI on a fresh database: [passed](https://github.com/svgJK/Planty/actions/runs/52194303763).

### Limitations

- Sign-up tells a visitor when an email already has an account. There is no email verification.
- Reminder choices are saved; nothing is sent yet.
- Photos are on local disk. HEIC (the iPhone default) is not accepted.
- Browser testing used Chromium only, not real devices, Safari or Firefox.

### Remaining and next

Day 3: species catalogue with a source per entry, plant information pages, identification (needs `PLANTNET_API_KEY` for a live test), care logic, watering schedules and the task system.
