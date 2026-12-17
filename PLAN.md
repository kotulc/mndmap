# Plan

**2026-12-05: a Markdown page is the source: read, a page with figures (mndsite the shell);
played, its sections are slides, full screen or as an overview.** Branch
`presentation-deck-refactor`; everything since `v0.3.1` is uncommitted (the user commits), and no
more tags for now (early, still moving). The vision is in [VISION.md](VISION.md), the deck format in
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
| **app** | `npm run build:app` → `dist/app/`: `?deck=<url>` opens any deck file, else the sample; the slide in the hash; its bar renames the deck, opens a file and saves the text (`src/app/Tools.tsx`, `src/source.ts`), 2026-12-13 |
| **source pages** | a Markdown page read as a deck (`src/page.ts`, `readPage`): sections are slides, ```` ```mndmap ```` blocks their drawings, the opening a title slide, problems named by section; `drawn()` and `mndmap page` give the page as a site reads it, each block its still; the app and CLI take `.md`; full screen shows the drawing alone (prose in the panel and the page) |
| samples | `samples/mndsite.md` (a source page: prose, drawings, Markdown cards), `samples/model-arlu.deck.yaml` (model v1 and its baseline, 5 slides), `samples/mndflow-shop.deck.yaml` (mndflow's "Tour the shop", given positions) |
| **cards** | a node's or slide's `body`: Markdown (`marked`, `src/markdown.ts`, raw HTML as text, unsafe links dropped) under a node's label, or as a slide's content beside its drawing (or alone); in the player, the stills (`foreignObject`) and the pages |
| **overview** | the `Player`'s second view (`src/player/Overview.tsx`), after mndsite's cards view: a tile per slide (its last frame's still, or its body) and the picked one told (line, body, steps, Play from here); a **stack** (tiles in a column beside the picked slide, its drawing or body over the panel; a wide player) or a **grid** (tiles over the panel; a narrow or upright player), the panel at the bottom at one height in both, so nothing moves from slide to slide, switched by the bar's icons (`src/player/Bar.tsx`); full screen zooms out of the picked slide's art and back (a view transition); arrows pick, Enter opens, Esc returns; the app opens on it; nodes raised off the ground (`--mm-node`, `--mm-stroke`); React Flow's mark hidden |
| not yet | editing beyond the title; the card code shared with mndsite (agreed, once the look is settled); tests (the design is still moving) |


## Picking it up

| | |
|---|---|
| run | `npm install` (builds the library too), `npm run dev`, then `http://localhost:5173/?deck=<url>` |
| commands | `npm run build` (library and CLI), `npm run build:app`, `npm run typecheck`; `node dist/lib/cli.js page <page.md> <out>`, `pages <deck> <out>` |
| mndflow | session "Mndflow recent updates and plans" owns `../mndflow` |
| suite | from 2026-12-12 this session leads the three projects' `unify-presentation` branches toward one suite (docs/suite.md) |
| mndsite | session `mndsite-55` owns `../mndsite`; never edit it, send it what mndsite needs. It embeds decks through `site/components/Deck.jsx` (docs/embedding.md) and maps its `--site-*` colours onto `--mm-*` |
| released | no new tags for now (the user, 2026-12-05); last `v0.3.1` at `dd6f333`; sites install `npm i github:kotulc/mndmap#<commit>`, and `mndsite-55` documents the `Deck.jsx` wrapper in mndsite's Site Projects page |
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
| 6 | **player controls**: built (2026-12-12, checked at 390×844 in Edge): back and next buttons by the steps, a sideways swipe steps, a narrow player keeps less room round its text, a laid-out drawing runs down an upright stage (`layout: auto`). Left: play and pause on screen; pinch and pan for given drawings on a phone | usable without a keyboard |
| 7 | **mndflow handoff** (with `mndflow-09`, 2026-12-05): mndmap does animation and presentation (taking over mndflow's player bar, step following, camera flights, line halos and drawing-in); mndflow generates diagrams from content and writes mndmap's format (YAML/JSON decks with given positions; ```` ```mndmap ```` for hand-written pages); one shared, data-only vocabulary of kinds, icons, hues and relation strokes (mndflow's `packages/theme/src/icons.tsx`, `docs/design/language.md`). Format additions it needs: node `icon`/`kind`, `hue`, `w`/`h`, `parent` (containers), ports; edge `points`, label place, relation type (dash, arrow); stable edge ids by name; nested decks (`into`); a camera cap of 1.5x. Format draft agreed with mndflow (2026-12-05, not built): `role` (vocabulary key: shape and default icon) takes over today's `kind`, and `kind` becomes the quiet display word; today's shapes map box→`block`, actor→`actor`, note→`note`; nodes gain `icon`, `hue`, `w`/`h`, `parent`, later `rows`; edges gain `id` (`from->to: label` when a pair repeats), `type`, `heads`, `points`, `label_at`, `hue`; `into` waits. **Decided by the user (2026-12-07, via mndflow)**: (1) mndflow lays out: generated decks give every node `at`, `w`, `h` and every edge `points`, `label_at`, drawn as given; dagre stays for hand-written decks; ports and lanes are plain nodes and edges. (2) mndflow embeds `Player` for presentations: it takes a deck object, fills a host's panel, and (built 2026-12-07, checked in Edge) a host can drive it: `slide`, `step`, `playing` move it, `onMove` reports its own moves, `bar={false}` hides its bar, and a swapped `deck` keeps the place within it. Open: shared node ids gliding between swapped decks (for `into`). (3) the vocabulary lives only in mndflow's packages, exported through `@mnd/kit` (roles, icon paths, relation styles, default colours); mndmap and mndsite keep none of their own, a local table only as a stand-in with matching keys. (4) no `document` in mndflow's base: file maps to role `block` with an `icon` until a package for external objects exists. Built (2026-12-07, stills checked): node `w`/`h`, edge `id` (`from->to: label` for a repeated pair), `points` (drawn unsmoothed), `label_at`. mndflow's vocabulary is exported (`@mnd/glyphs`, re-exported by `@mnd/kit`); mndmap will depend on a packed `@mnd/glyphs` (the user, 2026-12-07), asked of mndflow. Then (2026-12-07, checked in Edge on mndflow's `s10sonnet` decks: treemaps, a context diagram, a sequence): `role`/`kind`, `icon`, `hue`, `parent` (holders drawn under edges), edge `type`/`heads`/`dash`/`hue`, point nodes; `@mnd/glyphs` vendored (`vendor/`, bundled, so git installs need no mndflow); 0.2.0 (2026-12-12) adds `data_document`, `data_file`, `data_queue` (file nodes use `icon: data_file`, or `role: external` outside the system). Then (2026-12-12, mndflow playing its tours through `Player`, its own player deleted): heads wear their line's colour (accent when marked, the hue) at a fixed size; while a build lights anything the rest dims and earlier builds keep a soft accent; a lit line draws in, and a datum travels an edge with `flow: true`; the camera caps at 1.5x. Open: given cards draw at mndflow's sizes (13px name, 11px kind), in mndmap's sans font while mndflow's is monospace; mndflow's ports (named squares on a holder's wall) are to be drawn once it sends a deck with them | mndflow's tours (`samples/trial/s10sonnet`) play through mndmap as well as in mndflow, and its presentation code is deleted. **Changed by the user (2026-12-12)**: the player's redrawing of mndflow's diagrams read as jarring beside the editor; mndflow's presentations play on mndflow's own stage, animated by mndmap's motion (`lights`, `useMorph`, `useCamera`, `LitLine`, `useTouch`; docs/embedding.md "Motion"), and wells left mndmap. mndmap's own look stays for hand-written decks. **Then (the user, 2026-12-12)**: the player takes mndsite's interactive cards: flat, an identity edge in the hue, the accent on hover, a click flying the camera to one; the cards view itself stays mndsite's; `Caption` is exported for mndflow's stage. **Then (the user)**: a slide of cards (`layout: cards`, `src/cards/`, its tiling, fitting and zoom ported from mndsite's cards view; `samples/suite.md`); the caption's dots count slides, the one shown filling as it steps. **Then (the user, 2026-12-13, to mndflow)**: moving into a presentation still shifted the editor, so mndflow's tours stay put there (`frame`, `lights` and `LitLine` only) and "open as a deck" plays them in the `Player` over the editor; `useMorph`, `useCamera`, `useTouch` and `Caption` have no host now. **Then (the user, 2026-12-15)**: `hues: group | card | none`, on the deck or a slide; picking by ↓ ↑, told in the caption; `samples/suite.md` "Browse the suite". **Then (the user, 2026-12-16)**: one look, not two: the presentation look, its chips (a card's sections) outlined so they read apart from tiles (pages); mndsite's own panel stays in mndsite. mndsite's cards view runs on `table` (unify.29, mndsite 145bcae): chips one size a scene and on one line, words ending on a whole line, the open card's scene ringed |
| 9 | **source pages in mndsite**: built with `mndmap page` (2026-12-05), clean in both themes; a page's stills share one scale (each a share of the widest, or of a 760px column). Proposed, fits mndsite (awaiting the user there): its ingest draws ```` ```mndmap ```` blocks with `still()` (synchronous, no DOM; cached by the fence's hash), writes each page's deck as JSON, and a lazy Present button opens the `Player` | a source page is the only file: it builds as a page and presents from it |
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
| mndflow shop | a marked edge's arrow stays grey | fixed (2026-12-12): heads wear their line's colour |


## Open questions

| Question | Notes |
|---|---|
| beyond boxes | data charts (bars, lines), images, code on a slide: which first, and as nodes or as their own kind? |
| text | Markdown in `text` and labels too, or only in `body`? |
| look | the player's own dark/light tokens by default; mndflow's theme, or always the host's? |
