---
title: Publish as pages
moved_from: /pages/
description: Turn a deck into pages with pictures, from the command line
---

# Pages

**A deck is published two ways: played (full screen, with motion, or as an overview) or read as a
page.** A Markdown page is its own deck (docs/format.md): read, it is the page; played, its
sections are slides. The shape may still move.

## A page as a site reads it

```
mndmap page samples/mndsite.md docs/how --assets docs/_assets
```

The page as written, each ```` ```mndmap ```` block replaced by its still (its last frame, inlined)
at `<assets>/<name>/<NN-section>.svg`. A bridge until a site draws the blocks itself (mndsite,
proposed: its ingest calls `still()`, and a Present button opens the `Player` on the page).

## A deck as a folder of pages

```
mndmap pages <deck.yaml> docs/shop --route /shop --assets docs/_assets [--player Deck]
```

| Option | Means |
|---|---|
| `--route` | the folder's address in the site (`/shop`), for links between its pages; default the site's root |
| `--assets` | where stills and the deck go; a site copies only its content root's `_assets/`; default `<out>/_assets` |
| `--player` | `.mdx` pages that also play the deck through `@site/<Component>` |

On Windows' Git Bash, set `MSYS_NO_PATHCONV=1`, or `--route /shop` arrives as a Windows path.

| File | Holds |
|---|---|
| `index.md` | the deck's overview, titled `Overview`, its folder named by the deck: a section per slide, its last frame, its line, a link to its page |
| `01-<slug>.md` … | a page per slide: its body, then a section per frame (`Opening`, `Step 1` …), its still and its line (the opening's is the page's description), then a link to the next slide |
| `<assets>/<deck>/<page>-<step>.svg` | a still per frame |
| `<assets>/<deck>.deck.yaml` | the deck, for full-screen play |

## Views

| View | Is |
|---|---|
| **full screen** | the `Player`: motion between slides and builds |
| **overview** | every slide as a card (a section of `index.md`) |
| **page** | one slide, its frames as sections to flip or scroll through |

## Pages in mndsite

| | |
|---|---|
| order | `01-` prefixes order the sidebar; `index.md` comes first |
| frontmatter | `title` (`Overview`, or the slide's), `description` (the slide's line; shown in the sidebar and on cards), `folder_title` (the deck's, on the overview) |
| links | final routes (`/shop/02-the-front-door`), from `--route` |
| headings | short (the sidebar cuts at 26 characters): the frame's line goes under its still |
| stills | inlined (`![…](… "inline")`), so they follow the theme; their ids are prefixed by deck, slide and step |
| colours | `--mm-*` where set, else mndsite's `--site-gray-900` and `--site-primary-600`, else `currentColor` |
| full screen | `--player Deck` writes `.mdx` pages that import `@site/Deck` and play the deck from that slide (`start`); only for sites that have that component (mndsite's Site Projects example) |
| text size | node labels drawn at 20px, edge labels at 16px, so a wide drawing scaled to article width (~760 px) stays legible |

## Stills

`still(slide, step, name, drawing)` draws a frame as SVG without React Flow: hidden items left out,
marks in the accent, each label in a gap cut from the lines. A slide's stills share one frame (the
whole slide), so they line up when flipped through.

## Cards

| Card | Player | Still | Page |
|---|---|---|---|
| a node's `body` | Markdown under its label | its words, as SVG text cut to the card | in its stills |
| a slide's `body` | a column beside its drawing, or the whole stage | not drawn | Markdown under the page's title, before its frames; a slide that draws nothing has no stills |

A slide's body stays out of the overview: there, each slide is its line and its last frame.
