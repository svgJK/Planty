# External services

Terms checked 26 to 29 December 2026; verify them again before launch. Pl@ntNet, Open-Meteo and Google Gemini are connected and were checked live from GitHub Actions on 29 December 2026. Email sending is tested against a local test server only.

| Need | Service | Key | Cost and limits | Needed |
|---|---|---|---|---|
| Plant identification | [Pl@ntNet](https://my.plantnet.org/pricing) | `PLANTNET_API_KEY` | Free to 500 per day, commercial use allowed | Day 3 |
| Weather | [Open-Meteo](https://open-meteo.com/en/terms) | none | Free for **non-commercial** use under 10,000 calls per day; attribution required | Day 3 |
| Diagnosis from photos | [Gemini API](https://ai.google.dev/gemini-api/docs/pricing) | `GEMINI_API_KEY` | Free tier with low limits, or paid per use | Day 4 |
| Password reset email | Any SMTP provider | `SMTP_URL` | Depends on provider | Day 2 |
| Push notifications | Web Push (VAPID) | self-generated | Free. On iPhone and iPad the app must be added to the Home Screen | Day 5 |

## Settings

- `PLANTNET_API_KEY` must be set wherever the app runs. The GitHub secret only serves the CI check.
- Each person may identify 20 photos a day, to protect the shared quota.
- The photo is sent to Pl@ntNet after location data is removed.
- `WEATHER_ENABLED=off` stops all weather requests.
- `PLANTNET_API_URL` points identification somewhere else; the browser tests use it for a stand-in.

## Gemini

Read [Google's terms](https://ai.google.dev/gemini-api/terms) before real people use this:

- Users of an app built on the API must be 18 or older. The AI box asks people to confirm it; nothing verifies it.
- Offering the app to people in the EEA, Switzerland or the UK requires the paid tier.
- On the free tier Google may use photos and notes to improve its products, and people may review them.
- It may not be used for medical advice. Planty only asks about plants.

AI is opt-in for each check. Planty sends the photos, the ticked signs, the notes, and the plant's species, pot and soil. It never sends the person's name or email, or the plant's nickname or room. Each person has 10 AI checks a day. `GEMINI_MODEL` changes the model (default `gemini-3.8-flash`, with `gemini-3.5-flash-lite` when it is busy).

## Without a key

| Missing | Behaviour |
|---|---|
| Pl@ntNet | Identify says it is not configured. Adding a plant by hand still works |
| Gemini | Dr. Planty offers a rule-based symptom checklist, labelled as not AI |
| SMTP | In development only, the reset link is printed in the server log. In production, the page says reset is not set up |
| VAPID | In-app reminders only |

## Push reminders

- Make keys once with `pnpm exec web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`.
- Run `pnpm worker`; it checks every 15 minutes. Without it, nothing is pushed.
- A push says only how many reminders are waiting. Plant names are not sent through the push service.
- Only the push services of Chrome, Firefox, Safari and Windows are accepted, so the server cannot be pointed at another address.

## Personal use

Planty is for its owner's own use, so no paid tier is planned (decided 30 December 2026). This fits Open-Meteo's non-commercial terms. On Gemini's free tier, Google may use what is sent. Check both again if Planty is ever offered to other people, especially in the EEA, Switzerland or the UK.

## Plant data

Planty keeps its own catalogue in `data/species.json`: 16 common houseplants, each citing the NC State Extension Plant Toolbox page it was taken from. A fact the page does not state is left empty. Toxicity comes from that one source.

[Perenual's free tier](https://perenual.com/subscription-api-pricing) was rejected: 100 requests a day and only species IDs 1 to 3000.

## Testing with real services

The development workspace cannot reach Pl@ntNet or Open-Meteo. `pnpm test:live` runs in the `live` job in GitHub Actions on every push, with the keys stored as repository secrets. It fails if a service stops answering, which can also happen when a service is briefly overloaded.

This repository is public. Never commit a key.
