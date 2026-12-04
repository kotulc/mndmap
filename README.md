# mndmap

**Presentations that move: slide decks of drawings, written as YAML, played with motion.** A node
kept across slides moves to its new place, builds reveal one thing at a time, and the camera eases
to what matters. A React library on React Flow, and a static app that plays any deck file.

[VISION.md](VISION.md) says where this is going; [PLAN.md](PLAN.md) what exists and what is next;
[docs/format.md](docs/format.md) is the deck format, [docs/embedding.md](docs/embedding.md) how a
page plays one.

```yaml
title: How mndsite builds
slides:
  - title: Markdown in, a static site out
    nodes: [{ id: content, label: Markdown folder, kind: file }, { id: site, label: Static site }]
    edges: [{ from: content, to: site }]
    builds:
      - show: [site, content->site]
        text: Any static host can serve what it makes.
```

## Running it

```
npm install          # also builds the library (prepare)
npm run dev          # the app: http://localhost:5173/?deck=<url of a .deck.yaml>
npm run build        # the library in dist/lib/
npm run build:app    # the static app in dist/app/
```

In a page:

```jsx
import "mndmap/style.css";
import { Player, read } from "mndmap";

<div style={{ height: 480 }}><Player deck={read(text)} /></div>
```

Keys work while the player has the focus (a click gives it):

| Key | Does |
|---|---|
| → Space | next build, else next slide |
| ← | back |
| Home End | first slide, last |
| P | play at the deck's pace, or pause |

## Code

| Path | Holds |
|---|---|
| `src/deck.ts` | the format: read and checked |
| `src/frame.ts` | a place in a deck, and what it shows |
| `src/layout.ts` | drawings laid out or given |
| `src/player/` | the `Player`: stage, motion, cards, problems, styles |
| `src/index.ts`, `src/lib.ts`, `src/style.css` | the library's exports, its build entry and its stylesheet |
| `src/app/` | the static app |
| `samples/` | example decks |
