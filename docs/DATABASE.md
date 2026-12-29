# Database

Source of truth: [`src/db/schema.ts`](../src/db/schema.ts). Migrations are in `drizzle/`. `pnpm db:migrate` also loads `plant_species` from `data/species.json`.

| Area | Tables |
|---|---|
| Accounts | `user`, `session`, `account`, `verification`, `user_preferences`, `moderators` |
| Plants | `plant_species`, `locations`, `plants`, `plant_photos` |
| Care | `care_schedules`, `care_tasks`, `task_completions`, `soil_observations`, `light_readings` |
| Notifications | `notifications`, `push_subscriptions` |
| Health | `diagnoses`, `diagnosis_findings`, `treatment_plans`, `treatment_steps` |
| Journal | `journal_entries` |
| Community | `posts`, `post_photos`, `comments`, `likes`, `follows`, `reports` |
| Sharing | `collections`, `collection_plants`, `collection_members`, `invitations` |
| Learning | `guides` |

## Rules the database enforces

- A plant can only sit in its owner's room. Deleting the room keeps the plant.
- A collection can only contain its owner's plants.
- One schedule per task type per plant (custom tasks excepted).
- One task per schedule per due date, so generation can safely run twice.
- Lux is stored only for sensor readings.
- No self-follow. A report targets exactly one post or comment.
- Deleting a plant removes its photos' records, schedules, tasks and journal.

Deleting image **files** is application work: removing a photo or a plant deletes them. The database only removes records. There is no account deletion yet; when it is added it must delete that user's files too.
