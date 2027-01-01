---
title: The mnd suite
description: What the mnd projects share, and which one owns it
status: draft
---

# The mnd suite

Five projects, each useful alone. This page says what they share, for whoever changes one of them.

## Who does what

| Project | Does |
|---|---|
| **MndMap** | Plays presentations. Owns the shared look (`mndmap/theme.css`) and the library both apps open on (`mndmap/library`) |
| **MndFlow** | Draws a system from its cards. Owns the icons (`@mnd/glyphs`) and the reading of cards (`@mnd/cards`) |
| **MndSite** | Builds a site from Markdown, with cards and presentations in it |
| **MndHub** | Brings the sites together: search, activity, tags and a map of it all |
| **MndFeed** | Optional: answers the same live |
| **MndSpace** | Serves them together, and is their home |

## What depends on what

| Project | Uses | How |
|---|---|---|
| MndMap | `@mnd/glyphs`, `@mnd/cards` | Copies in `vendor/` |
| MndFlow | `mndmap` | A dependency, held at one commit |
| MndSite | `mndmap`, MndFlow's reader | A dependency held at one commit; a copy in `vendor/reader/` |

MndMap never depends on MndSite or on MndFlow's app. `npm run release:cards` and `npm run release:reader` in MndFlow refresh the copies.

## One look

- **Colors, type and spacing** are the `--mnd-*` variables of `mndmap/theme.css`, in four themes: light, dark, `modern` and `neo`.
  A site sets `--mnd-hue` and `--mnd-sat` for its accent.
- **Shared parts**, in the same file: the tool button (`.mnd-tool`), the card (`.mnd-card`), the chip (`.mnd-chip`), the
  breadcrumbs (`.mnd-crumbs`), and the side panel with its sections and rows (`.mnd-side`, `.mnd-block`, `.mnd-rows`).
- **Icons, line styles and colors of a kind** come only from `@mnd/glyphs`.
- **Where things stand on a page** is MndSite's `styles/frame.css`. The apps use the same columns, with where one is above the
  content, as a page has its breadcrumbs.

`samples/theme.html` on the dev server shows the parts in each theme (`?theme=modern`).

## Screens

| Screen | Must |
|---|---|
| Wide | Lists and details beside the content |
| Upright tablet | The content keeps its room; what is beside it may go under it or into a menu |
| Phone | One column. Nothing needs a hover, and what is pressed is at least 40px |

Check a change at 1440×900, 820×1180 and 390×844, in light and dark.
