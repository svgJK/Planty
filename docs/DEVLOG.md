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

## Day 3: 28 December 2026 (finished 29 December)

### Completed

| Item | Status |
|---|---|
| Plant catalogue: 16 plants with sources, search, pet-safe filter, plant pages | VERIFIED |
| Plant types that fill in names and care requirements | VERIFIED |
| Watering estimate with reasons and missing inputs; learns from soil reports | VERIFIED |
| Tasks: generated, custom, done, tomorrow, skip, missed, own interval, off, history | VERIFIED |
| Care Schedule page and "To do today" on Home | VERIFIED |
| Weather from Open-Meteo | VERIFIED live in CI |
| Photo identification with match scores, alternatives and adding the plant | VERIFIED: flow with a stand-in; the real service checked in CI |

### In progress

- Catalogue: 16 plants, no category browsing.

### Not started

Dr. Planty, guides and recommendations (Day 4), light, journal, Care Share and notifications (Day 5), community (Day 6).

### Bugs found and fixed

- A large phone photo (about 12 MB) crashed the upload. The browser now shrinks photos first.
- Test fixes: the Identify page now needs an account, so the signed-out accessibility check moved; the live test's photo search returned nothing.

### Unexplained

- One live CI request to Pl@ntNet failed; the next run, with the same photo and key, succeeded. The HTTP status was not recorded then. It is now.

### Tests

- Lint and type check: pass.
- 97 unit and database tests: pass.
- 51 browser checks: pass, 6 skipped on purpose (some run at one screen size only).
- Live: Open-Meteo answered; Pl@ntNet named a Wikipedia Monstera photo correctly (83%).

### Limitations

- No reminders are sent yet: tasks show only inside the app.
- Care advice is rules of thumb. Toxicity comes from one source.
- Identification was not tried with a real phone camera.

## Day 4: 29 December 2026 (finished 30 December)

### Completed

| Item | Status |
|---|---|
| Dr. Planty with AI: photos and notes, up to three causes with confidence and evidence | VERIFIED: flow with a stand-in; the real service read one photo in CI |
| Symptom checklist without AI, labelled | VERIFIED |
| Treatment plan, ticking steps, check-ins, resolve, delete | VERIFIED |
| Nine care guides with sources | VERIFIED |
| Plant suggestions: light, temperature, size, pet safety, experience, effort | VERIFIED |

### In progress

- Recommendations do not use saved rooms or humidity.

### Not started

Light Meter, journal, Care Share and notifications (Day 5), community (Day 6).

### Bugs found and fixed

- The first live Gemini request was refused as overloaded (503). Planty now asks a lighter model when that happens.

### Tests

- Lint and type check: pass.
- 119 unit and database tests: pass.
- 57 browser checks: pass, 6 skipped on purpose.

### Limitations

- Gemini read one real photo in CI. The quality of its diagnoses has not been evaluated.
- The 18-or-older box is not verified.
- No follow-up reminders are sent.
- Only saved cases count toward the 10 AI checks a day, so refused or failed checks are not limited.

### Unexplained

- One live CI run failed with code unchanged since a passing run: Pl@ntNet gave no answer within 20 seconds, and Gemini with a photo took longer than the test's 40 seconds. The test now allows Gemini more time.

### Stopped part way

The 5-hour usage limit stopped work on the evening of 29 December, while the recommendations were being written.

## Day 5: 30 December 2026

### Completed

| Item | Status |
|---|---|
| In-app reminders for due tasks and Dr. Planty follow-ups | VERIFIED |
| Web push and the worker that sends it | IMPLEMENTED: not tested on a real device |
| Journal, growth, repotting and health records, timeline, photo comparison | VERIFIED |
| Custom collections | VERIFIED |
| Light Meter: own judgement, camera estimate, placement advice | VERIFIED: camera estimate with generated photos only |
| Light Meter: device sensor | IMPLEMENTED: no device with one to test |
| Care Share: invitations, roles, shared schedule, assignment | VERIFIED with test accounts |

### In progress

Nothing from Day 5.

### Not started

Community, posts, follows, moderation and public collections (Day 6).

### Bugs found and fixed

- The invitation link pushed the Care Share page sideways on a phone.
- A task could stay assigned to someone after they lost access, so nobody was reminded.

### Tests

- Lint and type check: pass.
- 138 unit and database tests: pass.
- 69 browser checks pass at phone, tablet and desktop widths, 6 skipped on purpose, with accessibility scans on the new pages.

### Limitations

- Push needs `pnpm worker` running and has not reached a real phone or iPad.
- The camera estimate has not been compared with a real light meter. It needs a JPEG that keeps its exposure settings; whether iPad Safari keeps them is untested.
- Accounts do not verify email addresses, so an invitation relies on the link staying with the person it was sent to.
- Shared plants are listed under Care Share, not under My Plants.
- Care Share and reminders are reached from Home, not from the main navigation.

### Unexplained

- One full browser run had a single "404 Not Found" console error in the journal check. 18 repeats and the next full run passed. Errors now record the address, so a repeat will show what was missing.

