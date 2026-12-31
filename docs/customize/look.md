---
title: Change the look
description: Set the colors, the icons and the pace of a presentation, and match it to your page
---

# Change the look

## Cards

A card's heading can open with a color, an icon, or both:

```markdown
### :green store: Shop
```

| | Choices |
|---|---|
| **Colors** | `blue`, `cyan`, `green`, `yellow`, `orange`, `red`, `pink`, `purple` |
| **Icons** | Plain words, such as `person`, `store`, `clock`, `chart`, `document`, `gear` and `globe`. A word that is none is named as a problem, with the full list |

A [system card](/configure/system-cards) brings its own look, from the `look.yaml` beside the cards.

## Pace

A presentation plays by itself. `pace`, at the top of the page, is the seconds between steps:

```yaml
pace: 2        # 0 waits for a key
```

Unsaid, it is 1.6 seconds, or longer where there is more to read.

## The player on your page

The player follows your page's light or dark theme. To change its colors, set any of these under `.mm-player`:

```css
.mm-player { --mm-ground: #0c0e11; --mm-accent: #33a0ff; }
```

| Token | Colors |
|---|---|
| `--mm-ground` | The ground |
| `--mm-fill` | Panels and tiles |
| `--mm-ink`, `--mm-dim` | Words, and quieter words |
| `--mm-accent` | What is marked |
| `--mm-line` | Rules and borders |
| `--mm-node`, `--mm-stroke` | A card in a drawing, and its border |
| `--mm-wash` | Behind a card or tile that is picked |
| `--mm-unlit` | How faint the rest is while one thing is marked. A number, `.5` unless set |
| `--mm-font` | The font |

Pictures of slides use the same tokens where the page sets them.

## Colormaps

A colormap colors cards by their tags, for a site that shows many.

mndmap re-exports `@mnd/glyphs`' colormaps, so a host takes one package: `resolve(map, { tags, kind,
folder })` (the first rule giving a colour, in the map's order, a card's paths match), `status_of(map, card)` (the
first giving a status), `legend(map, used)` (colour rows, then status rows), `STATUS_ICON`, `is_status`, `tag(value)`
(a tag as all three tools write it: `Risk / Critical` is `risk/critical`), `under`, `problems`,
`paint_of`, `hue_of`, `ID_HUES` and their types. The same, alone (no React, no player, about 1 KB),
as `mndmap/colormap`, in ESM and CommonJS: for a host that resolves tags on every page. A deck carries the result, not the map: a node's
`colour` or `hue` and `status`, and the deck's `legend`. The types name `@mnd/glyphs`: a TypeScript host without it
sees them as `any`.
