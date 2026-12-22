# Design system (sampled by eye from the reference; adjust against it)

## Colour
| token | hex | use |
|---|---|---|
| --abyss | #2A060C | page base |
| --wine | #4F0F19 | section depth |
| --crimson | #9A2533 | liquid body |
| --coral | #EF6B72 | accent words, alerts |
| --blush | #FFC9B5 | lettering, primary buttons |
| --cream | #FFF1EA | text |
| --healthy | #A6D96A | healthy status only |

## Type
- Inflated display: rendered images (ASSETS.md). Fallback font: Titan One with a blush gradient and layered shadows.
- Headings and body: Albert Sans; italic bold for "Clarity", "Recurring outages", "Solution", "Higher Uptime".
- Scale: hero h1 clamp(3rem, 6vw, 6rem); h2 clamp(2rem, 3.6vw, 3.5rem); body 1rem-1.125rem, line-height 1.6.

## Glass
background rgba(255,220,210,.07); border 1px rgba(255,210,200,.22); backdrop blur 18px;
inner top highlight; shadow tinted wine, never grey. Radius: panels 28px, tiles 16px, buttons full.

## Layout
12 columns, max 1200px. Desktop hero: lettering and copy left (5), dashboard right (7).
Mobile: lettering, copy, buttons, dashboard; pipeline becomes a vertical pour.

## shadcn/ui
Button, Card, Dialog, Sheet (mobile nav), Tabs, Tooltip, Badge. Restyle through CSS variables;
no default shadcn look should remain visible.
