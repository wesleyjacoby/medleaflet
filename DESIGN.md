# Design

Sky and apricot: clean, soft and modern. The medicine screen starts with what to compare against
the box, then the leaflet opened out as section tiles. Tokens live in `styles.css`.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| bg | #f5f8fd | #0f1626 | page |
| surface | #ffffff | #1b2540 | tiles, inputs, results |
| ink / dim | #172640 / #47556f | #eef2fb / #b7c2da | text |
| accent | #2c5697 | #a9c8ff | links, page numbers, main button |
| sky, mid, apricot | #cfe2fc #e9e6f4 #ffd9bd | #1f3763 #342f52 #57362a | gradient card |
| butter | #fcecb4 | #4a4020 | "How to take it" tile, warnings |
| help | #ffdfdb on #7a1c14 | #4d1f1b on #ffd9d4 | poisons helpline only |

## Rules
- The gradient appears only on the identity card (medicine) and the search card. Tiles stay plain
  so text reads in bright light.
- System font. Heavy, tight headings; page numbers large with tabular figures.
- Corners: 1.4rem cards, about 1rem tiles and controls. Soft shadow in light mode, none in dark.
- Red is reserved for the helpline, which is fixed to the bottom of every screen.
- Motion: tiles rise once when a medicine opens; off when the phone asks for reduced motion.
- Tiles use short names for the six standard sections; the page number is always visible.
- The search screen has the masthead (icon, two-tone name, one line). Medicine screens keep a small
  plain name, so the medicine's own name leads.
