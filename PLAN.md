# Plan

**Handoff, 2026-12-04: mndmap is a presentation library with a working player, a static app and a
library build that mndsite can embed.** Branch `presentation-deck-refactor`, released as `v0.3.1` (the
user commits). The vision is in [VISION.md](VISION.md), the deck format in
[docs/format.md](docs/format.md), the embedding contract in [docs/embedding.md](docs/embedding.md).
The old site-cards build is in git history (`c61f170`); its cards view lives in mndsite.


## Where we are

| Built | State |
|---|---|
| **format** | YAML decks read and checked (`src/deck.ts`): a `DeckError` lists every problem by its place, YAML syntax included |
| **frames** | where a deck is (slide, step) and what it shows there (`src/frame.ts`); an edge shows once it and both ends do |
| **layout** | laid out in layers (dagre, `right` or `down`) or given (`at` on every node) (`src/layout.ts`); laid-out edges routed round nodes with room for their labels |
| **player** | `Player` (`src/player/`): shared nodes move and resize between slides (~0.9 s) with their edges bending along, leaving ones fade, builds reveal and ring, the camera eases to the focus; edges end in arrows; fills its container; keys only while focused; `start`, `hash`, `focus` props; renders on a server |
| **problems** | `Problems` shows a `DeckError`'s list in the player's place |
| **library** | `npm run build`: `dist/lib/mndmap.js` (ESM, 12 KB; React a peer; React Flow, js-yaml, dagre, d3-shape external), `index.d.ts`, `style.css` (19 KB); `prepare` builds it on a git install |
| **app** | `npm run build:app` → `dist/app/`: `?deck=<url>` opens any deck file, else the sample; the slide in the hash |
| samples | `samples/mndsite.deck.yaml`, `samples/model-arlu.deck.yaml` (model v1 and its baseline, 5 slides), `samples/mndflow-shop.deck.yaml` (mndflow's "Tour the shop", given positions) |
| not yet | the CLI; on-screen controls; tests (the design is still moving) |


## Picking it up

| | |
|---|---|
| run | `npm install` (builds the library too), `npm run dev`, then `http://localhost:5173/?deck=<url>` |
| commands | `npm run build` (library), `npm run build:app`, `npm run typecheck` |
| mndsite | session `mndsite-55` owns `../mndsite`; never edit it, send it what mndsite needs. It embeds decks through `site/components/Deck.jsx` (docs/embedding.md) and maps its `--site-*` colours onto `--mm-*` |
| released | `v0.3.1` tagged at `dd6f333` (2026-12-04: routed edges, arrows, edges kept through moves); `v0.3.0` at `4d30879`; sites install `npm i github:kotulc/mndmap#v0.3.1`, and `mndsite-55` documents the `Deck.jsx` wrapper in mndsite's Site Projects page |
| verified by mndsite 2026-12-04 | the packed build in a scratch mndsite site: static export with `BASE_PATH` (prerender included), `style.css` in the site's CSS, React Flow drawn in headless Edge, a broken deck shown by `Problems`; no hook or duplicate-React errors |
| verified 2026-12-04 | `renderToString` of `Player` and `Problems` in plain Node from the built package (no `window`); `npm pack` installed into a scratch project with its own React: server render, a Vite bundle with `mndmap/style.css`, and in the browser: fills a 480 px box, ignores keys until clicked, owns →/← once focused, leaves a page field's typing alone. The app: builds, slides by key, `#3` opens slide 3, a missing or broken deck shows its problems; motion sampled frame by frame |
| how to check | drive Edge headless with Playwright (`playwright-core` from the npx cache, `channel: "msedge"`); sample `getBoundingClientRect` each animation frame to see motion (not `msedge --headless --screenshot`: it doesn't advance animation frames, so fades and the camera look stuck); on Windows, a stopped background dev server can leave its Node child running: check the port and `taskkill` it |


## Next

| # | Step | Done when |
|---|---|---|
| 1 | **the format, settled**: try it on real decks (mndsite, model-arlu, an mndflow presentation) and fix what reads badly. model-arlu done (2026-12-04): it led to routed edges, arrows, and edges kept through a move (React Flow hid them while nodes were remade each frame, since v0.3.0); mndflow's shop tour done (2026-12-04): given edges cut at node borders; see the findings below | three decks read well and play without workarounds |
| 2 | **motion**: edges drawing in from their start, labels following, the camera holding while a slide's builds stay in view | a build's change is seen, not just present |
| 3 | **player controls**: on-screen step, play and pause, the slide list; touch swipe | usable without a keyboard |
| 4 | **agent CLI**: `mndmap check <deck>` (problems by place), `mndmap view <deck>` (opens the app), a still per slide as SVG | an agent can write, check and preview a deck alone |
| 5 | **mndflow**: it hands its presentations over as decks of given drawings; its docs (`backlog.md`, `code-homes.md`, `definitions.md`) stop describing the old mndmap viewer | mndflow plays through mndmap |
| 6 | tests, once the format holds; the server-render check first (mndsite's build depends on it) | |


## Format findings (step 1)

| Deck | Read badly | State |
|---|---|---|
| model-arlu | an edge crossing several layers cut through the nodes between; a back edge (a loop) ran under nodes; labels had no room | fixed: edges follow dagre's routes (`src/player/Line.tsx`) |
| model-arlu | a loop's direction was unreadable | fixed: arrows |
| model-arlu | every node is declared again on each slide it appears on (label and kind repeated) | open: ties to "one drawing or many" |
| model-arlu | a label wants a second, smaller line (`Signed tags` / `z ∈ [−1, 1]`) | open |
| model-arlu | a six-node chain laid `right` draws small; the author has to pick `down` or split the slide | open: the camera could follow builds instead of fitting all |
| model-arlu | a long route can still clip a node's corner (dagre's routing) | minor |
| mndflow shop | an edge between given positions ran centre to centre, its arrow inside the target | fixed: cut at both nodes' borders |
| mndflow shop | one drawing over several slides means declaring every node again, positions included (slide 3: 9 nodes) | fixed (the user, 2026-12-05): the deck's drawing, slides `use` it and add given nodes |
| mndflow shop | a build's `focus` zooms right in, cropping its neighbours; mndflow holds the view while a step's nodes are in it | fixed (the user, 2026-12-05): the camera holds while a build's items are in view; `focus` still fits |
| mndflow shop | opening a box (mndflow's `open`) is a box fading out as its parts fade in; it reads, but nothing shows the parts came from it | kept for now (the user, 2026-12-05): no containment yet |
| mndflow shop | a marked edge's arrow stays grey | minor |


## Open questions

| Question | Notes |
|---|---|
| beyond boxes | data charts (bars, lines), images, code on a slide: which first, and as nodes or as their own kind? |
| text | Markdown in `text` and labels? |
| embedding | `Player` takes a parsed deck; should it also take React Flow nodes and edges directly (mndflow)? |
| look | the player's own dark/light tokens by default; mndflow's theme, or always the host's? |
| React Flow attribution | the "React Flow" mark shows in the corner; keep it, or hide it under their pro terms? |
