# External services

Terms checked 26 December 2026; verify them again before launch. Email sending is built and tested against a local test server. No outside service is connected yet.

| Need | Service | Key | Cost and limits | Needed |
|---|---|---|---|---|
| Plant identification | [Pl@ntNet](https://my.plantnet.org/pricing) | `PLANTNET_API_KEY` | Free to 500 per day, commercial use allowed | Day 3 |
| Weather | [Open-Meteo](https://open-meteo.com/en/terms) | none | Free for **non-commercial** use under 10,000 calls per day; attribution required | Day 3 |
| Diagnosis from photos | [Claude API](https://docs.claude.com) | `ANTHROPIC_API_KEY` | Paid per use | Day 4 |
| Password reset email | Any SMTP provider | `SMTP_URL` | Depends on provider | Day 2 |
| Push notifications | Web Push (VAPID) | self-generated | Free. On iPhone and iPad the app must be added to the Home Screen | Day 5 |

## Without a key

| Missing | Behaviour |
|---|---|
| Pl@ntNet | Identify says it is not configured. Adding a plant by hand still works |
| Claude | Dr. Planty offers a rule-based symptom checklist, labelled as not AI |
| SMTP | In development only, the reset link is printed in the server log. In production, the page says reset is not set up |
| VAPID | In-app notifications only |

## Decisions for the owner

- **Will Planty be commercial?** If so, Open-Meteo needs a paid plan.

## Plant data

[Perenual's free tier](https://perenual.com/subscription-api-pricing) allows 100 requests a day and covers only species IDs 1 to 3000. That is too thin to depend on, so Planty will keep its own catalogue of common plants (Day 3), with a source cited for each entry. Toxicity stays "unknown" unless a reliable source says otherwise.

## Testing with real services

The development workspace used on Day 1 could not reach Pl@ntNet or Open-Meteo (blocked by its network policy). Live tests for them will run in GitHub Actions, with keys stored as repository secrets. Until such a run passes, those features are at most IMPLEMENTED, not VERIFIED.

This repository is public. Never commit a key.
