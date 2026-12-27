# Design system

The reference is a plant nursery: stake labels, leaf greens, soil and water.

## Signature

The **plant tag** (`.plant-tag`): a card with a pointed top and a tie hole. It is used only to present a plant. Everything else stays plain, so the shape keeps its meaning.

## Colour

Tokens live in `src/app/globals.css`. A test checks text pairs against WCAG AA.

| Token | Hex | Use |
|---|---|---|
| `paper` | #f0ede3 | Page background |
| `surface` | #fbfaf5 | Cards, bars |
| `line` | #dbd7c8 | Borders |
| `ink` | #16261c | Text |
| `muted` | #526357 | Secondary text |
| `leaf` / `leaf-dark` | #1f5a3a / #143d27 | Primary actions |
| `sprout` | #c9e29a | Highlight fill |
| `water` | #1d668f | Watering, focus ring |
| `sun` | #875809 | Due soon |
| `danger` | #9c372a | Destructive, overdue |

Colour never carries meaning alone; pair it with text or an icon.

## Type

- Bricolage Grotesque: headings.
- Figtree: everything else. Scientific names in italic.

Both are bundled with the app, so no font requests leave it.

## Layout

| Width | Navigation |
|---|---|
| below 768px | Bottom bar: Home, Plants, Schedule, Identify, More |
| 768 to 1023px | Icon rail |
| 1024px and up | Labelled sidebar |

Content is left aligned, at most 56rem wide.

## Writing

Plain sentences, sentence case. A button says what it does. Errors say what happened and what to do next. Only a light theme exists so far.
