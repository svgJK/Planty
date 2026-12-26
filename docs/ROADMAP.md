# Roadmap

One day is one calendar day.

| Day | Date | Deliverable |
|---|---|---|
| 1 | 26 Dec 2026 | Plan and foundation |
| 2 | 27 Dec 2026 | Accounts and plant collection |
| 3 | 28 Dec 2026 | Identification, care schedules, tasks |
| 4 | 29 Dec 2026 | Dr. Planty, guides, recommendations |
| 5 | 30 Dec 2026 | Light, journal, organisation, Care Share, notifications |
| 6 | 31 Dec 2026 | Community and integration |
| 7 | 1 Jan 2027 | Testing, fixes, deployment documentation |

## Day 2, in order

Each step is written test-first and ends with a commit.

1. **Accounts:** register, log in, log out, password reset. Check: a browser test of the whole flow; protected pages redirect when signed out.
2. **Onboarding and settings:** name, units, timezone, location, experience, reminder preferences. Check: values survive a reload.
3. **Access rules:** one server function answering "what may this user do with this plant?". Check: every role in the architecture table.
4. **Rooms and plants:** add, edit, delete, search. Check: user B gets "not found" for user A's plant.
5. **Photos:** type and size checks, resizing, location metadata removed, private delivery. Check: a disguised non-image is refused.
6. **Plant profile and Home dashboard** built from real data.

## Known risks

- Days 5 and 6 are the heaviest. If time runs short, the unfinished part is reported as such, not stubbed.
- Identification and diagnosis cannot be VERIFIED without real API keys.
- Push notifications need a real device and HTTPS to be fully verified.
