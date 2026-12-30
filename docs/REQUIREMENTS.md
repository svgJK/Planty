# Requirements checklist

From the project brief. Status changes to VERIFIED only after a test passes.

| ID | Requirement | Day | Status |
|---|---|---|---|
| A1 | Register, log in, log out | 2 | VERIFIED |
| A2 | Password reset | 2 | VERIFIED against a test mail server; no real email provider connected |
| A3 | User profile and settings | 2 | VERIFIED |
| A4 | Location and climate, measurement units | 2–3 | VERIFIED: weather is read for the saved location |
| A5 | Plant-care onboarding, notification preferences | 2 | VERIFIED: saved settings decide when reminders are written |
| B1 | Add, edit, delete plants | 2 | VERIFIED |
| B2 | Custom names, acquisition date, rooms | 2 | VERIFIED |
| B3 | Upload plant photos | 2 | VERIFIED |
| B4 | Search by common or scientific name (own plants and catalogue) | 2–3 | VERIFIED |
| B5 | Plant profile with care requirements, toxicity, status, upcoming tasks | 2–3 | VERIFIED for the 16 catalogue plants; other plants get tasks but no care data |
| B6 | Add a plant from a photo identification | 3 | VERIFIED |
| C1 | Watering advice from plant, pot, soil, light, weather, season, history | 3 | VERIFIED as written rules of thumb; not validated horticulturally |
| C2 | Watered, postpone, adjust, dry or wet soil, history | 3 | VERIFIED |
| D1 | Task types: water, fertilise, mist, prune, repot, clean, soil, pest, custom | 3 | VERIFIED for generated and custom tasks |
| D2 | Generated recurring tasks, completion, missed, snooze, history | 3 | VERIFIED |
| D3 | In-app and push notifications | 5 | In-app VERIFIED; push IMPLEMENTED, delivery to a real device not tested |
| E1 | Diagnosis from photos and symptoms with confidence, evidence, causes | 4 | VERIFIED: flow with a stand-in; the real service read one photo in CI. Diagnosis quality is not evaluated |
| E2 | Treatment steps, prevention, follow-up, saved and tracked | 4 | VERIFIED; follow-up reminders are written |
| F1 | Identify from camera or upload, confidence, alternatives | 3 | VERIFIED for uploads; camera capture not tried on a real phone |
| G1 | Feed, posts with photos, post page, comments, likes, follows | 6 | NOT STARTED |
| G2 | Public profiles, discovery and search, sharing tips | 6 | NOT STARTED |
| G3 | Reporting and moderation | 6 | NOT STARTED |
| H1 | Invite people; share a plant or a whole collection; roles | 5 | VERIFIED: invitations for all plants or a collection, three roles. A single plant is shared as a collection of one |
| H2 | Assign tasks, see completed and upcoming, stay in sync | 5–6 | VERIFIED: assignment, completion by a carer, shared schedule. Pages update on load, not live |
| I1 | Rooms, categories, custom collections | 5 | VERIFIED: rooms and custom collections (collections serve as categories) |
| I2 | Journal, milestones, repotting and health records, timeline | 5 | VERIFIED |
| I3 | Compare photos over time | 5 | VERIFIED |
| J1 | Light assessment: sensor where possible, camera estimate, manual | 5 | Manual VERIFIED; camera estimate VERIFIED with generated photos only; sensor IMPLEMENTED, no device to test |
| J2 | Compare with plant needs and suggest placement | 5 | VERIFIED |
| K1 | Recommendations by light, room, space, pets, experience, effort | 4 | IMPLEMENTED for light, temperature, size, pets, experience, effort; not by room or humidity |
| K2 | Searchable plant catalogue and categories | 3–4 | IN PROGRESS: search and filters work; 16 plants; no category browsing |
| L1 | Guides: watering, repotting, propagation, pruning, feeding, pests, soil, recovery, seasons | 4 | VERIFIED: nine short guides with sources |
| X1 | Original visual identity, eight-item navigation, responsive | 1 | VERIFIED |
| X2 | Validation, error, loading and empty states | 2–7 | IN PROGRESS |
| X3 | Accessibility and performance review | 7 | NOT STARTED |
| X4 | Setup, deployment and external service documentation | 7 | IN PROGRESS |
