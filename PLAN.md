# Plan

**2026-12-05: mndmap plays decks full screen and writes them out as pages mndsite builds; decks
are to publish as sites, mndsite the shell.** Branch `presentation-deck-refactor`, released as
`v0.3.1`; the deck drawing, the camera hold, stills, pages and the CLI are uncommitted (the user
commits). The vision is in [VISION.md](VISION.md), the deck format in
[docs/format.md](docs/format.md), the embedding contract in [docs/embedding.md](docs/embedding.md),
pages in [docs/pages.md](docs/pages.md).
The old site-cards build is in git history (`c61f170`); its cards view lives in mndsite.


## Where we are

| Built | State |
|---|---|
| **format** | YAML decks read and checked (`src/deck.ts`): a `DeckError` lists every problem by its place, YAML syntax included; the deck's drawing, which slides `use` and add given nodes to |
| **frames** | where a deck is (slide, step) and what it shows there (`src/frame.ts`); an edge shows once it and both ends do |
| **layout** | laid out in layers (dagre, `right` or `down`) or given (`at` on every node) (`src/layout.ts`); laid-out edges routed round nodes with room for their labels |
| **player** | `Player` (`src/player/`): shared nodes move and resize between slides (~0.9 s) with their edges bending along, leaving ones fade, builds reveal and ring, the camera holds while a build's items are in view, else eases to the focus; edges end in arrows; fills its container; keys only while focused; `start`, `hash`, `focus` props; renders on a server |
| **problems** | `Problems` shows a `DeckError`'s list in the player's place |
| **stills** | `still()` (`src/still.ts`): a frame as SVG without React Flow; themed through `--mm-*`, then mndsite's `--site-*`, then `currentColor`; label gaps cut by a mask |
| **pages** | `pages()` (`src/pages.ts`): the overview, a page per slide with a section per frame, the stills; `.mdx` with a full-screen player on `--player` (docs/pages.md) |
| **CLI** | `mndmap check`, `mndmap pages` (`src/cli.ts`, built to `dist/lib/cli.js`, the package's `bin`) |
| **library** | `npm run build`: `dist/lib/mndmap.js` and `cli.js` sharing a chunk (ESM; React a peer; React Flow, js-yaml, dagre, d3-shape, marked external), `index.d.ts`, `style.css` (19 KB); `prepare` builds it on a git install |
| **app** | `npm run build:app` → `dist/app/`: `?deck=<url>` opens any deck file, else the sample; the slide in the hash |
| samples | `samples/mndsite.deck.yaml` (with Markdown cards), `samples/model-arlu.deck.yaml` (model v1 and its baseline, 5 slides), `samples/mndflow-shop.deck.yaml` (mndflow's "Tour the shop", given positions) |
| **cards** | a node's or slide's `body`: Markdown (`marked`, `src/markdown.ts`, raw HTML as text, unsafe links dropped) under a node's label, or as a slide's content beside its drawing (or alone); in the player, the stills (`foreignObject`) and the pages |
| **overview** | the `Player`'s second view (`src/player/Overview.tsx`), after mndsite's cards view: a tile per slide (its last frame's still, or its body) and the picked one told (line, body, steps, Play from here); a **stack** (tiles in a column beside the picked slide drawn large; a wide player) or a **grid** (tiles over the panel; a narrow or upright player), switched by the bar's icons (`src/player/Bar.tsx`); full screen zooms out of the picked slide's art and back (a view transition); arrows pick, Enter opens, Esc returns; the app opens on it; nodes raised off the ground (`--mm-node`, `--mm-stroke`); React Flow's mark hidden |
| not yet | on-screen controls beyond the overview; tests (the design is still moving) |


## Picking it up

| | |
|---|---|
| run | `npm install` (builds the library too), `npm run dev`, then `http://localhost:5173/?deck=<url>` |
| commands | `npm run build` (library and CLI), `npm run build:app`, `npm run typecheck`; `node dist/lib/cli.js pages <deck> <out>` |
| mndsite | session `mndsite-55` owns `../mndsite`; never edit it, send it what mndsite needs. It embeds decks through `site/components/Deck.jsx` (docs/embedding.md) and maps its `--site-*` colours onto `--mm-*` |
| released | `v0.3.1` tagged at `dd6f333` (2026-12-04: routed edges, arrows, edges kept through moves); `v0.3.0` at `4d30879`; sites install `npm i github:kotulc/mndmap#v0.3.1`, and `mndsite-55` documents the `Deck.jsx` wrapper in mndsite's Site Projects page |
| verified by mndsite 2026-12-04 | the packed build in a scratch mndsite site: static export with `BASE_PATH` (prerender included), `style.css` in the site's CSS, React Flow drawn in headless Edge, a broken deck shown by `Problems`; no hook or duplicate-React errors |
| verified 2026-12-04 | `renderToString` of `Player` and `Problems` in plain Node from the built package (no `window`); `npm pack` installed into a scratch project with its own React: server render, a Vite bundle with `mndmap/style.css`, and in the browser: fills a 480 px box, ignores keys until clicked, owns →/← once focused, leaves a page field's typing alone. The app: builds, slides by key, `#3` opens slide 3, a missing or broken deck shows its problems; motion sampled frame by frame |
| how to check | drive Edge headless with Playwright (`playwright-core` from the npx cache, `channel: "msedge"`); sample `getBoundingClientRect` each animation frame to see motion (not `msedge --headless --screenshot`: it doesn't advance animation frames, so fades and the camera look stuck); on Windows, a stopped background dev server can leave its Node child running: check the port and `taskkill` it |


## Next

| # | Step | Done when |
|---|---|---|
| 1 | **the format, settled** on three real decks: model-arlu and mndflow's shop done (routed edges, arrows, edges kept through a move, the deck's drawing, the camera hold); mndsite's deck left; findings below | three decks read well and play without workarounds |
| 2 | **pages in mndsite**: wide figures agreed (the user, 2026-12-05): mndsite proposes `"inline wide"` (a frame grown past the article column; no full bleed yet), and mndmap marks wide stills once it lands.  mndsite built the shop's pages (2026-12-05): themes, ids, sidebar and section cards read well; its fixes applied (`--assets` to the content root's `_assets/`, `--route` for final links, `Overview` with `folder_title`, no repeated opening line, text sized for article width); its `Deck` takes `start` (mndsite, uncommitted). Verified by mndsite after the fixes: every link resolves, stills inline without warnings, sidebar and opening read right; it fixed its breadcrumb (`folder_title`) and its excerpts (taken before SVGs are inlined). Open: edge labels still ~9px at article width | a deck's folder builds into a site whose pages and cards read well in both themes |
| 3 | **cards that hold Markdown**: built (2026-12-05) on `samples/mndsite.deck.yaml` (a text slide, a body beside a drawing, file nodes with bodies), seen in the player and stills in both themes, pages written. mndsite built its pages (2026-12-05): clean in both themes, no style leaks either way. Open: node bodies read ~7px in a still scaled to the article (wide figures should fix it); an opening frame keeps the whole slide's frame, so a one-node opening has empty room (kept: frames line up); a node's height is estimated, not measured; a body's headings become page sections (kept, as mndsite reads sections) | a slide of text and a node with a few lines read in all three: done, bar node bodies at article width |
| 4 | **an overview view in the player**: built (2026-12-05), seen in both themes, wide and narrow; keys, hash and picks checked in Edge. Then (2026-12-05) the zoom, the stack and grid layouts and the bar's icons, checked in Edge in both themes and upright. Open: the zoom is the browser's view transition (a cut where there is none, e.g. older Firefox); mndsite's `Deck` still opens full screen (it could pass `view="overview"`); other views worth trying: a scroll of every slide's frames (the pages' shape, in the player) | the player moves between overview and full screen |
| 5 | **motion**: edges drawing in from their start, labels following | a build's change is seen, not just present |
| 6 | **player controls**: on-screen step, play and pause, the slide list; touch swipe | usable without a keyboard |
| 7 | **mndflow**: it hands its presentations over as decks on the deck's drawing; its docs (`backlog.md`, `code-homes.md`, `definitions.md`) stop describing the old mndmap viewer | mndflow plays through mndmap |
| 8 | tests, once the format holds; the server-render check and the pages output first | |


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
| text | Markdown in `text` and labels too, or only in `body`? |
| embedding | `Player` takes a parsed deck; should it also take React Flow nodes and edges directly (mndflow)? |
| look | the player's own dark/light tokens by default; mndflow's theme, or always the host's? |
