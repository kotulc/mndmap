# Plan

**2026-12-03: mndmap restarted as a presentation library** (branch `presentation-deck-refactor`).
The old site-cards build is in git history (`c61f170`); its cards view now lives in mndsite. The
vision is in [VISION.md](VISION.md), the deck format in [docs/format.md](docs/format.md).


## Where we are

| Built | State |
|---|---|
| **format** | YAML decks read and checked (`src/deck.ts`): every problem reported at once, by its place |
| **frames** | where a deck is (slide, step) and what it shows there (`src/frame.ts`) |
| **layout** | laid out in layers (dagre, `right` or `down`) or given (`at` on every node) (`src/layout.ts`) |
| **player** | React Flow stage: shared nodes move and resize between slides, others fade, builds reveal and ring, the camera eases to the focus; keys, play at the deck's pace, `#n` per slide (`src/player/`) |
| **app** | `?deck=<url>` opens any deck file, else the sample; a broken deck shows its problems (`src/app/`) |
| sample | `samples/mndsite.deck.yaml` |
| not yet | the CLI, tests (the design is still moving) |


## Running it

| Command | Does |
|---|---|
| `npm install`, `npm run dev` | the app on Vite's dev server; `?deck=` takes a deck's URL |
| `npm run build` | the static app in `dist/` (relative paths: any folder or host) |
| `npm run typecheck` | TypeScript |


## Next

| # | Step | Done when |
|---|---|---|
| 1 | **the format, settled**: try it on real decks (mndsite, model-arlu, an mndflow presentation) and fix what reads badly | three decks read well and play without workarounds |
| 2 | **motion**: edges drawing in from their start, labels following, a slide's camera holding while its builds stay in view | a build's change is seen, not just present |
| 3 | **player controls**: on-screen step, play and pause, the slide list; touch swipe | usable without a keyboard |
| 4 | **agent CLI**: `mndmap check <deck>` (problems by place), `mndmap view <deck>` (opens the app), a still per slide as SVG | an agent can write, check and preview a deck alone |
| 5 | **mndflow**: it hands its presentations over as decks of given drawings | mndflow plays through mndmap |
| 6 | tests, once the format holds | |


## Open questions

| Question | Notes |
|---|---|
| beyond boxes | data charts (bars, lines), images, code on a slide: which first, and as nodes or as their own kind? |
| text | Markdown in `text` and labels? |
| one drawing or many | mndflow plays one drawing with a moving camera; slides here each have their own. Should a deck be able to keep one drawing across slides? |
| embedding | `Player` takes a parsed deck; should it also take React Flow nodes and edges directly? |
| look | mndflow's theme tokens, or the host page's? |
