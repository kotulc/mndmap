---
title: Embed a deck
description: Play a deck in your own React page
---

# Embedding a deck

**A page plays a deck with the `Player` component, one stylesheet and a deck file's text.** The
contract below is what mndsite uses to embed decks in site pages.

```jsx
import "mndmap/style.css";
import { DeckError, Player, Problems, read } from "mndmap";

export default function Deck({ source }) {
  try {
    return <div style={{ height: 480 }}><Player deck={read(source)} /></div>;
  } catch (e) {
    if (e instanceof DeckError) return <Problems problems={e.problems} />;
    throw e;
  }
}
```

## Install

| | |
|---|---|
| from git | `npm i github:kotulc/mndmap#<tag>`: `prepare` builds the library on install |
| peers | `react` and `react-dom` 18, the page's own |
| dependencies | `@xyflow/react`, `js-yaml`, `@dagrejs/dagre`, `d3-hierarchy`, `d3-shape`, `marked`, left external for the page's bundler |
| module | ESM only |

## The package

| Import | Is |
|---|---|
| `mndmap` | `read`, `DeckError`, `Player`, `Problems`, and the pieces they use (`frame`, `step`, `place`) with their types |
| `mndmap/style.css` | everything the player needs: React Flow's base (under `.react-flow`) and the player's (under `.mm-player`) |

## The Player

| Prop | Default | Means |
|---|---|---|
| `deck` | (required) | a deck from `read(text)` |
| `start` | 1 | the slide it opens at |
| `hash` | `false` | keep the slide in the address's hash (`#3`), as the standalone app does |
| `focus` | `false` | take the keyboard's focus on mount, as the standalone app does |
| `slide`, `step`, `playing` | none | held by the host (slide and build from 0): each change moves the player there; the player still moves itself and reports it through `onMove`, so either side drives. A host keeping them should set them from `onMove` |
| `bar` | `true` | show the bar (title, trail, place, views); a host with its own controls hides it |
| `embed` | `false` | part of a page: the stage alone, no overview (`view` is ignored); **Present** opens it over the whole window with both views, and **Close** or Esc gives the page back at the slide reached |
| `tools` | none | the host's own buttons, at the bar's top right; the trail, place and views then sit under a line, in the body (on a window under 500px high, all on one line) |
| `onTitle` | none | makes the title editable, called with the new one; the host gives back a `deck` titled so |
| `onMove` | none | called on every move with `{ slide, step, full, playing }` (slide and build from 0), so a host can follow along |
| `view` | `"full"` | the view it opens in: `"full"` (full screen), `"overview"` (laid out by the player's own shape), `"grid"` or `"stack"`; a slide in the hash opens full screen |

- **Swapping decks**: a new `deck` keeps the place, kept within the new deck; give `slide` and
  `step` with it to move.
- **Size**: it fills its container; the page sets the height. Give it the reader's shape rather
  than a fixed height: `aspect-ratio: 16 / 10` on a wide page, `3 / 4` under 640px wide
  (`max-height: 85vh` on both), so a phone held up gets an upright stage, where a laid-out drawing
  runs down.
- **Touch**: a sideways swipe on the stage steps (a finger or a pen; a mouse drag selects text) (it sets `touch-action: pan-y`, so the page still
  scrolls); a pinch, a double tap or a double click zooms the drawing (up to 4x; on the ground, a card takes its own tap) (a drawing given wide stays readable on a
  phone; the next step frames it again); back and next buttons sit by the steps; the bar's buttons
  are `--mnd-target`. A laid-out drawing runs whichever way draws it larger (down on a phone held up); a given one (`at`) is drawn as
  given, and on a stage under 520px wide where its labels would fall under 12px the camera starts closer in: on
  its first nodes, then on what each step shows or marks (a pinch out shows the whole).
- **Cards**: a click or a tap on a card flies the camera to it (and
  pauses playing); again, the ground, Esc or Backspace goes back, and the next step frames as usual. Tab
  and ↓ ↑ reach the cards, Enter picks one. On a slide of cards (docs/format.md) a click opens the
  card, and goes out a level at a time.
- **Keys**: only while it has the focus (a click or Tab gives it). It handles →, Space, ←,
  ↓, ↑, Backspace, Home, End, P and Esc (full screen), the arrows, Home, End and Enter (overview), and calls `preventDefault` on each, so the page's own shortcuts
  (which skip handled events) never fire for them; unfocused, it takes no key.
- **Views**: full screen and the overview share the slide: the one picked in the overview opens
  full screen (Enter, a double click, the bar's icon; Play from here also starts it playing), and Esc or Backspace goes back to it; the bar's trail (Overview / slide / card) goes back to any level. The
  overview is a **stack** (a column of tiles beside the picked slide
  drawn large and told; a wide player) or a **grid** (tiles over a panel; a player under 980px
  or upright), until the reader picks one of the bar's icons; under 600px always a grid, the stack not offered.
- **Zoom**: full screen grows out of the picked slide's art and shrinks back into it, through a
  view transition (`document.startViewTransition`); without one, or for a reader who asks for less
  motion, it cuts. It adds `mm-zooming` to `<html>` while it runs.
- **Playing**: Play from here, P, or the button by the steps, which pauses it too; at the end it plays
  from the start. A deck with `pace: 0` has no button. A deck plays by itself when it is opened, and one in a page (`embed`)
  when most of it is in sight, until the reader takes over; `playing={false}` turns that off, as does a reader's
  setting for less motion. A line under the button shows how long until the next step.
- **Presented** (`embed`): a modal `<dialog>`, over whatever the page stacks or clips, holding the focus;
  the page behind does not scroll. In the page, Esc is left to the page unless a card is open.
- **Attribution**: React Flow's corner mark is hidden (`hideAttribution`); React Flow is MIT. A
  development build warns about it in the console once; production builds don't.
- **Server rendering**: renders on a server (`renderToString`) without touching `window` or
  `document`; motion, the camera and the reader's motion setting start when it mounts.
- **Colours**: tokens under `.mm-player`, which a page may set: `--mm-ground`, `--mm-fill`
  (panels, tiles), `--mm-node` (a node's card: the ink at 8% over the ground unless set), `--mm-line`, `--mm-stroke`
  (a node's border: the ink at 32%), `--mm-ink`, `--mm-dim`, `--mm-accent`, `--mm-font`, `--mm-wash` (behind a picked card or tile), `--mm-unlit` (the opacity of what a build leaves unlit, default .5; what holds a lit item stays lit). Stills take `--mm-node`
  and `--mm-stroke` too, else a tint of the text colour.

## A deck closed

`Stack` draws a deck as a pile of cards, its first drawing on the face. Pressed, it plays the deck over the whole
window, and Close or Esc gives the page back:

```jsx
import { read, Stack } from "mndmap";

<Stack deck={read(text)} text="What it is, in a line" />
```

`unit` and `count` say what it holds when not slides ("12 pages"), `cover` is a picture for its face (default: the deck's own `cover`; `placed(deck, url, root)` resolves that
from where the deck was fetched), and `start`
the slide it opens at. A host that opens a `Player` over its page itself passes `onLeave`, which Close and Esc call.
`bar` may be a function: it gets all the bar would show, for a host that draws it elsewhere.

## A deck that does not read

`read` throws a `DeckError` whose `problems` list each problem by its place
(`slides[0]: edge a->b names no node "b"`, `yaml: …` for a syntax error). Show them with
`Problems` instead of letting the page fail.


## Motion on a host's own stage

A host that draws its own diagrams on React Flow can play them with mndmap's motion instead of the
`Player`, so a presentation is the host's diagram, animated. Its stage stays its own; mndmap
supplies what moves and how it looks. mndflow takes `frame`, `lights` and `LitLine`, so its tours
leave the editor still, and opens the `Player` for a deck.

| Export | Does | Where |
|---|---|---|
| `frame(slide, step)`, `step(deck, at, by)` | what a place shows, marks and lights; the next place. `slide` is any `Steps`: ids (an edge's ends), builds, text, `focus` | anywhere |
| `lights(frame, items)` | each node's and edge's class (`mm-hidden`, `mm-marked`, `mm-unlit`, `mm-past`; `mm-in-shift`, `mm-in-zoom` or `mm-in-none` on what a build with that `transition` shows) and whether a line is lit `now` | put `className` on the host's nodes and edges |
| `follow(route, from, to)` | an edge's route carried along as its ends move | the host's edge points while nodes morph |
| `LitLine({ path, flow, markerStart, markerEnd })` | a lit line drawn in, a datum travelling a dataflow; its heads fill as it reaches them, given the edge's markers in the accent (`url(#id)`) | inside the host's edge, when `now` |

- **Styles**: put `mm-motion` on an ancestor of React Flow's nodes (the element round the host's
  `<ReactFlow>`, or `<ReactFlow className>` itself); an edge's label or end words, rendered in
  React Flow's label layer, take the edge's look with `mm-edge-label` beside its className; `mndmap/style.css`
  styles the classes there (fades, dimming by `--mm-unlit`, marks ringed on the host's own
  cards, past builds' soft accent, the draw-in). Its colours follow `--mnd-*`.
- **Items**: `lights` takes `{ id, parent?, from?, to? }`: a node with its holder, an edge with
  its ends, the same ids the host's stage uses.


## Cards on a host's own page

A host with its own tree of cards draws them with the player's card code:
tiles filling the stage, chips, opening by zoom, in the one look.

| Export | Does |
|---|---|
| `table(host, tree, still)` | draws `tree` in `host` (sized by the host, `mm-cards` on it, inside an `mm-motion` element for the tokens): `show(id)` zooms to a card's scene (at once when `still`), `light(looks)` gives cards `lights` classes (the open card's scene only `mm-marked`, a ring), `close()` lets go |
| `Tree`, `Entry` | `{ root, entries }`; an entry is `{ id, title, said, tally, parent?, kids, colour? }`: `said` is HTML, `tally` the line under a box's name ("3 cards"), `colour` any CSS colour |

- Every tile, box and chip carries `data-card="<id>"`: a host picks, links or tells cards by
  delegating its own events on `host`.
- Styles come with `mndmap/style.css`; colours follow `--mnd-*`.

## Colormaps

mndmap re-exports `@mnd/glyphs`' colormaps, so a host takes one package: `resolve(map, { tags, kind,
folder })` (the first rule giving a colour, in the map's order, a card's paths match), `status_of(map, card)` (the
first giving a status), `legend(map, used)` (colour rows, then status rows), `STATUS_ICON`, `is_status`, `tag(value)`
(a tag as all three tools write it: `Risk / Critical` is `risk/critical`), `under`, `problems`,
`paint_of`, `hue_of`, `ID_HUES` and their types. The same, alone (no React, no player, about 1 KB),
as `mndmap/colormap`, in ESM and CommonJS: for a host that resolves tags on every page. A deck carries the result, not the map: a node's
`colour` or `hue` and `status`, and the deck's `legend`. The types name `@mnd/glyphs`: a TypeScript host without it
sees them as `any`.

## A side panel

`mndmap/theme.css` holds the suite's one side panel, which mndsite's sidebar and mndflow's explorer both use: plain HTML, no script.

| Class | Is |
|---|---|
| `.mnd-side` | the panel: a column of blocks |
| `.mnd-side-head` | its title: an `svg`, then a `div` with an `h2` and the line under it |
| `.mnd-block` | a block that folds: `<details>`, its `<summary>` an `svg`, a name and a `.mnd-count` |
| `.mnd-rows` | a list in a block, each row a link or a button with an `svg`, a `span`, and a `small` under its words; `aria-current` or `aria-pressed` marks one |
| `.mnd-switch` | an empty `span`, last in a row with `role="switch"` |

A host that keeps what is folded keeps the blocks' names in `localStorage`, under `mnd.folded`.
