# mndmap

**Presentations that move, written as Markdown pages.** A page's sections are its slides and a
fenced `mndmap` block in one is its drawing: read, it is a page with figures; played, a node kept
across slides moves to its new place, builds reveal one thing at a time, and the camera eases to
what matters. A React library on React Flow, a static app that plays any deck, and a CLI; and the
mnd suite's one look (`mndmap/theme.css`), shared with mndsite and mndflow ([docs/suite.md](docs/suite.md)).

[VISION.md](VISION.md) says where this is going;
[docs/configure/format.md](docs/configure/format.md) is the deck format, [docs/advanced/embedding.md](docs/advanced/embedding.md) how a
page plays one, [docs/advanced/pages.md](docs/advanced/pages.md) how a deck becomes pages a site builds.

````markdown
# How mndsite builds

## Markdown in, a static site out

One build turns a folder into pages.

```mndmap
nodes: [{ id: content, label: Markdown folder, kind: file }, { id: site, label: Static site }]
edges: [{ from: content, to: site }]
builds:
  - show: [site, content->site]
    text: Any static host can serve what it makes.
```
````

## Running it

```
npm install          # also builds the library (prepare)
npm run dev          # the app: http://localhost:5173/?deck=<url of a .md page or .deck.yaml>
npm run build        # the library in dist/lib/
npm run build:app    # the static app in dist/app/
```

The command (after `npm run build`; `mndmap` once installed):

```
node dist/lib/cli.js check samples/mndsite.md                  # every problem, by its section
node dist/lib/cli.js page samples/mndsite.md out/              # the page with its figures drawn
node dist/lib/cli.js pages samples/model-arlu.deck.yaml out/   # a page per slide, for mndsite
```

In a page:

```jsx
import "mndmap/theme.css";   // the suite's tokens: the player follows them
import "mndmap/style.css";
import { Player, read } from "mndmap";

<div style={{ aspectRatio: "16 / 10", maxHeight: "85vh" }}><Player deck={read(text)} /></div>
```

Keys work while the player has the focus (a click gives it):

| Key | Does |
|---|---|
| → Space | next build, else next slide |
| ← | back |
| Home End | first slide, last |
| P | play at the deck's pace, or pause |
| ↓ ↑ | the next card on the stage, the one before |
| Enter | on a card: closer (or opened, on a slide of cards), or back; a click does the same |
| Esc Backspace | out one level: back from a card, else the overview: every slide as a tile; arrows pick, Enter zooms into full screen there |

On touch: swipe sideways to step, pinch or double tap to zoom; the back and next buttons by the
steps work with any pointer.

The app opens on the overview: a stack beside the picked slide when the player is wide, a grid over it
when narrow or upright; the bar's icons switch between grid, stack and full screen. `#3` opens
slide 3 full screen.

The app's header, and the row under its divider:

| | Left | Right |
|---|---|---|
| header | the deck's title: click to rename it (Enter keeps, Esc drops) | **Open** a `.md` or `.deck.yaml` file; **Save** the deck as its text file |
| body's first row | the trail: Overview / slide / card, each a way back | where you are, and the views |

Save downloads the file as it was written, only the title changed; a renamed deck's file is named
after its title. Nothing is kept in the browser: a reload drops an opened file and an unsaved name.

## The site

The docs and the app, published with [mndsite](https://github.com/kotulc/mndsite) on every push to
`main` (`.github/workflows/pages.yml`). Settings are in `mndsite.yaml`; `docs/home.md` shows the app,
which is built into `site/assets/` and ignored by Git. A page in `docs/` with `status: draft` is not
published.

```
npm run build:site                 # the app and the samples, into the site
npx github:kotulc/mndsite dev      # the site: http://localhost:3000
```

## Code

| Path | Holds |
|---|---|
| `src/deck.ts` | the format: read and checked |
| `src/source.ts` | a deck's text, renamed and saved as its author wrote it |
| `src/glyphs.ts` | mndflow's vocabulary (`@mnd/glyphs`) as drawn: icons, shapes, hues, heads |
| `src/page.ts` | a Markdown page read as a deck |
| `src/frame.ts` | a place in a deck, and what it shows |
| `src/layout.ts` | drawings laid out or given, edges routed |
| `src/markdown.ts` | a card's Markdown as safe HTML |
| `src/still.ts`, `src/pages.ts` | a frame as SVG; a deck as pages |
| `src/cli.ts` | the `mndmap` command |
| `src/player/` | the `Player`: stage, motion, cards, problems, styles |
| `src/index.ts`, `src/lib.ts`, `src/style.css` | the library's exports, its build entry and its stylesheet |
| `src/app/` | the static app |
| `samples/` | example decks |
