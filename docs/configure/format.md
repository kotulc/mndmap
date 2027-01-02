---
title: Deck format
moved_from: /format/
description: How a Markdown page or a YAML file becomes slides
---

# Deck format

**A deck is a Markdown page: each section a slide, a fenced `mndmap` block its drawing and the
builds that reveal it, one key press each.** The same file reads as a page (a site draws each block
as a figure) and plays as a presentation. A deck can also be a YAML file of slides (generated decks,
mndflow's). Draft, 2026-12-05: the shape is still moving.

## A page

````markdown
---
title: How mndsite builds a site
pace: 2
---

# How mndsite builds a site

A site from a folder you already keep.           <- the opening: the deck's cover, this its line

## Markdown in, a static site out                <- a slide

One build turns a folder into pages.             <- its line (the first paragraph)

The folder is the site's content ...             <- its body: in the overview's panel and the page

```mndmap
nodes:
  - { id: content, label: Markdown folder, kind: file }
  - { id: site, label: Static site }
edges:
  - { from: content, to: site }
builds:
  - show: [site, content->site]
    text: Any static host can serve it.
```
````

| Page | Deck |
|---|---|
| frontmatter `title`, else `# Title` | the deck's title; `pace` from the frontmatter |
| the opening, before the first `##` | the deck's cover, when it says anything or the frontmatter has a `cover`; with no paragraph, its line is the `description` |
| `## Section` (an mndsite `[#id]` dropped) | a slide titled by it |
| its first paragraph | the slide's line |
| the rest of its prose (lists, `###` headings, code) | the slide's body |
| a ```` ```mndmap ```` block in it, YAML | the slide's `nodes`, `edges`, `layout`, `use`, `focus`, `builds` (below) |
| a ```` ```mndmap ```` block before the first section | the deck's drawing |
| `###` and deeper headings in a section whose block says `layout: cards` | its cards (below, "A slide of cards") |

Full screen shows a slide's drawing and its line, kept clean; its body shows in the overview's
panel and on the page, and on full screen only for a slide that draws nothing. The first slide, when it draws nothing, is
the cover: its title large, its line and body, and beside them the deck's `cover` or its first
drawing. Problems are named
by section (`## What ingest writes.builds[0]: no item "x"`).

## A YAML deck

```yaml
title: How mndsite builds
pace: 2                         # seconds between builds while playing; 0 waits for a key
slides:
  - title: One file configures it
    text: Only the title is required.
    layout: right               # right, down or auto (default); leave out when every node has `at`
    nodes:
      - { id: yaml, label: mndsite.yaml, kind: file }
      - { id: config, label: Config }
    edges:
      - { from: yaml, to: config, label: load_config }
    builds:
      - show: [yaml]
        text: mndsite.yaml holds every setting.
      - show: [config, yaml->config]
        mark: [config]
        text: load_config fills each unset key with a default.
```

| Key | On | Required | Means |
|---|---|---|---|
| `title` | deck, slide | yes | the deck's name; the slide's one point |
| `link` | slide | no | `{ title, url }`: where to read more, offered under the slide's line |
| `cover` | deck | no | a picture's address (or `{ url }`), relative to the deck's file: shown on the cover and wherever the deck shows closed; default: its first drawing |
| `nodes`, `edges`, `layout` | deck | no | the deck's drawing: placed once, for slides that `use` it |
| `use` | slide | no | `all`, or ids of the deck's nodes this slide draws, at their places; the deck's edges between them come along |
| `hues` | deck, slide | no | a slide of cards' colours (below); a slide's own override the deck's |
| `pace` | deck | no | seconds between builds while playing; unsaid, 1.6 or longer where there is more to read; `0` only moves on a key |
| `transition` | deck, slide, build | no | how a slide, or what a step shows, comes in, the slide before going out as it does: `shift` (default: the two pass as one strip, forward from the right, back from the left), `fade` (one into the other), `zoom` (growing in), `morph` (between two drawings, what both share glides to its new place and the rest fades: for stops on one drawing; elsewhere, and for a step, a fade), `none` (at once). The deck's sets every slide's and step's; a slide's its own and its steps'; a build's its own |
| `legend` | deck | no | what the deck's colours and statuses mean: rows of `name` and `colour`, `hue` or `status` (never a status and a colour); with a legend, every status the deck shows needs its row; shown under Key in the overview's panel and, in full screen, behind the bar's Key |
| `text` | slide, build | no | one line: under the slide's title as it opens, then each build's |
| `body` | slide | no | Markdown: the slide's content, in the overview's panel and its page; on full screen only when it draws nothing |
| `layout` | slide | no | `cards` (below), a visual ([Cards and visuals](/configure/visuals)), a `plot` or a `figure` ([Plots and figures](/configure/plots)), or `auto` (default: whichever way draws it larger on the stage, so down on a phone held up; right in stills), `right` or `down`: mndmap lays the drawing out in layers |
| `nodes` | slide | no | `id`, `label` (default: the id), `body` (Markdown under the label, making it a card of text), `role` (a key of mndflow's vocabulary: its shape and default icon; default `block`), `kind` (a word shown over the label), `icon` (a vocabulary icon in place of the role's), `colour` (1–8: the theme's identity `--mnd-id-N`, following the theme) or `hue` (0–360, an exact hue; never both), tints it, `status` (`done`, `active`, `blocked` or `planned`: where its work stands, an icon in ink left of its kind's word), `parent` (the node holding it, drawn under it, and round what it holds where places are not given), `end` (`in` or `out`: drawn before or after all the rest), `holds` (what is inside it and not drawn, as words or `{ name, colour }`: small cards in its own, three at most, or two and how many more), `deck` (`true`: it has a presentation, and stands as a stack of slides), `at: [x, y]`, `w`, `h` (its size, else estimated from its text), `size` (its label in px); `portrait: { at, w, h }` (its place on an upright stage: a drawing given twice, every node then giving one, is drawn so where the stage is taller than wide); on a slide that `use`s the deck's drawing, added beside it and each needs `at` |
| `edges` | slide | no | `from`, `to`, `label`, `type` (its relation's name), `heads: [start, end]` (vocabulary head shapes or `none`; default `[none, arrow]`), `dash` (`dashed`, `dotted`), `colour` or `hue`, `flow: true` (a dataflow: a datum travels it when its build plays), `points: [[x, y], …]` (its line, end to end), `label_at: [x, y]`; `portrait: { points, label_at }` (its line in the drawing's portrait); its id is `id` when given, else `from->to`, or `from->to: label` for a pair drawn again |
| `axes` | slide | no | the two questions of a matrix of four parts: `{ across: [left, right], up: [bottom, top] }` |
| `rows` | slide | no | the rows of a matrix, by the label of the nodes in each column: `[Needs, Risk]`; never with `axes` |
| `focus` | slide | no | items the camera fits as the slide opens and for builds naming no focus; default: every shown node |
| `builds` | slide | no | in order; each names items by id |
| `show` | build | no | items revealed from this build on; until then they are hidden |
| `mark` | build | no | items ringed while this build is current |
| `focus` | build | no | items the camera fits; without it the camera holds while what the build shows or marks is in view, else fits the slide's shown items |

## A slide of cards

````markdown
## The suite at a glance

Click a card to open it.

```mndmap
layout: cards
```

### mndflow                                      <- a card

Models a system as blocks and relations.         <- what it says

#### Tours                                       <- a card inside it
````

| | |
|---|---|
| what it draws | its cards in reading order, all one size and no larger than they read well at; a card holding others shows them as small cards inside where they fit, else names them in chips |
| opening one | a click, a tap, or ↓ ↑ and Enter: the stage zooms into it; a card holding none shows its words large; the ground, ×, Esc or Backspace goes back out, one level at a time |
| → and ← | still step the deck, from any depth |
| chips | a card's own cards, named in outlined chips where their tiles don't fit; tiles are filled, chips outlined, all one size in a scene; a chip's name that doesn't fit is cut short (…); a tile's or open card's words that don't fit end on a whole line, fading |
| picking | ↓ ↑ pick a card, told in the caption's line; it goes when another card opens |
| `hues` | `group` (default): each top-level card takes the next identity hue, and what it holds wears it; `card`: every card takes the next among those beside it; `none`: no identity hues; a card's `hue` overrides any |
| ids | a heading's `[#id]`, else its words (`The look` is `the-look`, a repeat `the-look-2`); a `nodes` entry by that id adds to the card (`{ id: the-look, hue: 290 }`) |
| builds | `mark` lights cards and `show` reveals them, each at the level holding them; `focus: [id]` opens that card; a build naming none goes back to the whole |
| in YAML | `layout: cards` and `nodes` with `label`, `body`, `parent`; no `edges`, no `use` |

`samples/suite.md` is an example.

## How it plays

| Moment | What moves |
|---|---|
| a slide opens | nodes it shares with the last slide (same `id`) move and resize to their new place, their edges bending with them; the rest fade out or in; the camera eases to the new view |
| a build | its items fade in, its marks ring, the camera stays (or eases to its focus), its text replaces the line |
| → or Space | the next build, else the next slide; ← goes back the same way (while the player has the focus) |
| (entering) | it plays by itself; any move by hand stops it. It waits for a reader who asks for less motion |
| P | play: a build every `pace` seconds, to the end; or pause |

## Drawings

- **One drawing or many**: a slide has its own drawing, or draws part of the deck's (`use`). Slides
  on the deck's drawing keep every node where it is; opening a box is the box leaving and its parts
  arriving (`samples/mndflow-shop.deck.yaml`).
- **Laid out**: without `at`, mndmap places nodes in layers along the edges (`layout`); each edge
  runs straight where it can, else with square corners round the nodes between its ends, clear of the
  other lines and labels, and ends in an arrow.
- **Cards**: a node or a slide with a `body` holds Markdown (CommonMark and GitHub's tables and
  lists). A node's box grows to hold it, sized by estimate; raw HTML shows as text and links keep
  to web, mail and in-site addresses, since the app opens any deck it is given.
- **Given**: with `at` on every node, the drawing is placed as written; edges run along their
  `points` as written (unsmoothed), else straight from node to node. A generated deck (mndflow's)
  gives every node `at`, `w`, `h` and every edge `points` and `label_at`; mndmap draws it as given,
  its cards' text at mndflow's sizes (13px, kind 11px). An unlabelled node a pixel or two wide is a point (a
  port, a lifeline's end): only an edge's anchor.
- **Given cards** (a node with `w` and `h`) draw the suite card's head row: icon and label on the
  left, `kind` on the right (dropped first when both don't fit: the name wins), a left edge in its `hue`; laid-out cards centre their label under
  `kind`.
- **Vocabulary**: roles, icons and heads are mndflow's (`@mnd/glyphs`, vendored in `vendor/` and
  bundled); mndmap keeps none of its own. Shapes: `actor` rounded, `note` dashed, every other role a
  block. An older deck's `kind: box | file | actor | note` reads as a role (`file`: a block with a
  text icon).
