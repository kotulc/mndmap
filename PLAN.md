# Plan

**2026-12-03: the cards view moved into mndsite** (branch `add-mndmap-cards` in `../mndsite`): ingest builds the deck (`scripts/cards.mjs` → `public/cards.json`), the viewer is `components/cards/` and `CardsView.jsx`, on by default (`cards_view`). Flowcharts were dropped. Everything below describes mndmap as it was before the move, kept until the current state is committed; then this repo's build side and its `mndsite/` copy go, and mndmap starts over as a React animation and presentation library that mndflow uses (VISION to be rewritten then).

| Move status | |
|---|---|
| in mndsite | the deck, the viewer, docs (`configuration#cards-view`, components, content pipeline, metadata spec, CHANGELOG); runs on Node 18; static export under a base path |
| still open there | consumer components are drawn as static markup in cards: an interactive one (model-arlu's `Experiment`) would show dead controls; live rendering is the alternative |
| here, next | delete `src/` build side, `scripts/`, `samples/`, `mndsite/`; rewrite VISION and this plan for the library |

**Handoff, 2026-12-01: mndsite's Browse Pages button shows the site as cards, picked by the arrow keys and told in the panel as its pages are: title, labels, text, sections. The shell is synced to upstream `e5a760a`.** What exists, how to pick it up, what comes next. The vision is in [VISION.md](VISION.md).


## Where we are

| Built | State |
|---|---|
| **cards view** (`--view`) | mndsite's **Browse Pages** button opens the site's deck (`site.json`) in the article column, at the overview with the page picked; the address and sidebar follow the card opened; the button again closes it, at the scroll it left; any link out leaves it; a card's address, loaded, opens there. Nothing is put in the pages |
| **text** | cards and panel read as the site's pages do (`.mm-md` in `deck-style.ts`); code is highlighted at build by Shiki (`src/code.ts`), as Nextra does, in the same CSS variables |
| **page decks** | headings → cards, and only they are: lists and tables are a section's detail; relationships (links, mentions), listed in the panel as Related, not drawn; flowcharts drawn in the panel; keys, swipe, hash per card |
| **site deck** (`--cards`) | `_assets/mndmap/site.html`: site → folders → pages → sections; Esc zooms out; page links listed as Related |
| **runtime** | one script: standalone diagram pages, or `mndmap.mount(el, deck, { start, picked, signal, focused, label })` in a host page; colours from `--mm-*` tokens the host sets |
| **shell** | `mndsite/`: a copy of mndsite (from its `c797ebc`, updated to `e5a760a` as a patch), committed here and ours to change; `mndsite.yaml` content is the try build. `npm run dev` installs its packages (once per lockfile), clears Next's cache, ingests and runs `next dev` on :7350; refuses to start while :7350 is taken |
| **scenes** | a card with pages or sections is a scene filling the stage (`runtime/scene.ts`); one without is lit in the scene that holds it, its text in the panel. Tiles (`render/tiles.ts`) are sized so names fit, with room for an excerpt and chips where a card has both; folders are boxes of tiles when there is room, else a tile of chips. Built scenes are kept until the window is resized |
| **zoom** | `runtime/camera.ts`: a window grows from the card's own tile, box or chip to the stage, and back; each scene moves as one rigid picture, so nothing shuffles or pops in. Between branches it goes out to what holds both, then in. Speeds: `ZOOM`, `HOP` in `runtime/deck.ts` |
| **reading order** | `nav_order` (mndsite's, passed by `scripts/try.mjs`), then by name: the deck, its tiles and the panel match the sidebar |
| **keys** | arrows pick the nearest tile on the stage (`nearest` in `runtime/scene.ts`), told in the panel without moving the address; Enter opens it, or reads its page when it has no parts (so does a double click); Space and Shift+Space step through reading order, skipping folders with nothing to tell |
| **going back** | Esc (Backspace, a click on the ground) first drops a pick (a section in focus: back to its page), then goes out a scene: to where it was opened from by a click on the stage, else the one holding it, with what was left picked; always ends at the overview. Esc held, or Home, goes straight there |
| **panel** | breadcrumbs from the site by its name; a title as a page's, "Read the page" after it; then the page's header (labels, date, reading time) and description; Pages and Sections as mndsite's section cards, in reading order, each with an excerpt. The overview, named Pages, starts with its first page picked, as does any folder with no page of its own; Related; `page 3 of 22`, `section 4 of 6` at the foot; a section without sections is lit on the stage and told here in full. Under 980px wide it sits below the stage, which takes 66% of the height |
| flows | Mermaid flowcharts; in a card's panel they fill its width, in the page's or host's colours (`RULES` in `render/theme.ts`, in `cards.css`) |
| not yet | tests (design still moving) |


## Picking it up

| | |
|---|---|
| branch | `dynamic-content-linking`; the user commits |
| run | `npm install`, `npm run dev` (first run also installs `mndsite/`'s packages, ~30s), then `http://localhost:7350/about-original/`; one dev at a time |
| adapter | `mndsite/components/CardsView.jsx`: mndsite's side (the Browse Pages button, theme mapping, hiding the page and scroll, the address by shallow routing, links and history, image paths, labels); the core stays host-free |
| ours in the copy | `components/CardsView.jsx`; `theme.config.jsx` (the button is it); `components/AutoRedirect.jsx` (folders keep the hash); `scripts/text.js` (MDX code is no excerpt); `mndsite.yaml` (`content` only: take upstream's and set it). Everything else is upstream's |
| upstream updates | read-only, as a patch: `git -C ../mndsite diff <at> HEAD \| git apply --directory=mndsite` (`<at>` is the commit in the shell row), then record the new commit here and in `scripts/shell.mjs`. `mndsite.yaml` will not apply: add `--exclude=mndsite/mndsite.yaml` and merge it by hand |
| samples | `about-original.md` (the target); `/about` is mndsite's own |
| verified | headless Edge, on mndsite's docs, at 1440×900, 910×1400 and 820×1180: all cards visited, no name cut off, every tile with text and sections shows both; every tile in all 44 scenes is reached by arrows; Esc from every card ends at the overview; Space walks every card in order; fast and interrupted keys, resizing, light and dark, the standalone pages. Opening, closing, links out, back, search and loaded addresses: in dev, in a production export, and in one served under a subpath. Playwright's Firefox: the same keys and walk, in dev. A clean copy installs and builds. mndsite's tests at `e5a760a`: the ingest and component tests pass with upstream's `mndsite.yaml`; with ours, 2 ingest ordering tests fail (its drafts are under `docs/`, our content is the try build), and the smoke tests need an exported `dist/`. Not checked: zoom frames since the keys came, a screen reader, dates and reading times (no sample has one) |
| how to check | at rest, measure every tile of every scene at several window shapes; in motion, pause `getAnimations()` and set `currentTime`, as live screenshots are too slow to show a shuffle. Look at the frames too: counts miss what eyes catch. The scripts were throwaway, not in the repo |

**mndsite is copied in, decoupled.** `mndsite/` is mndmap's own copy for experimenting; edit it freely. The `../mndsite` checkout is a separate project: never touch it. Changes worth keeping there get proposed, not ported.


## Next

| # | Step | Done when |
|---|---|---|
| 1 | **content the cards miss**: JSX shows as text | every page's cards say what its text says |
| 2 | **scenes, rough edges**: in short, narrow windows (820×1180) a few tiles miss their text or sections; in portrait some of the overview's folders are chips, as many as fit being boxes; folders have no text of their own to excerpt; tiles with little to say stay part empty; a folder's tiles are arranged anew in its own scene (a fade, not a move); wide code and tables are cut at a tile's edge; sections of only code or tables list without an excerpt; the first zoom into a page can drop frames on the dev server | the overview reads at a glance in any window |
| 3 | the open questions below, then tests once the shape holds | |


## Settled

| Decision | |
|---|---|
| no `sitemap` fence | the site deck does its job; the fence, `render/treemap.ts` and `runtime/map.ts` removed |
| drawings | in the host's colours (`--mm-*`), filling the panel's width |
| titles | mndsite's: frontmatter `title`, else the file's name, never the H1 (`site.ts`); all 22 match the sidebar |
| folder links | a link to a folder without a page (`/updates`) is linked as the folder (`kind: "folder"` in `links.ts`): the site decides what is there (mndsite: the Feed, or a redirect) |
| no `cards` fence | the cards view exists only through Browse Pages; the fence, its framed deck page and the still poster removed. `--cards` still writes `site.html`, the whole site's deck as a page |
| owner of the cards view | mndsite, built in upstream: the adapter is mndsite's knowledge (router, DOM, chips, image paths, tokens); mndmap keeps a host-free core and its contract |
| Esc/Backspace on a page | open the cards only once the reader has opened them this visit (`sessionStorage`) |
| `site.html` (`--cards`) | kept, as a dev tool |
| layers | overview → folder → page → section → the page's text: Enter (or a double click on a tile with no parts) goes down one, Esc (or Backspace) up one. Esc or Backspace on a page reopens the cards at the card read (`CardsView.jsx`), else the page's card, once opened this visit |
| wide flows | a click on a flowchart in the panel shows it full size over the stage (fitted, at most 2×); Esc or a click closes it |
| Esc | drops a pick first where the card in focus tells something itself (a page, a section), then goes out; the overview and bare folders go straight out |
| old part addresses | `#heading.item` opens at the heading, and the address is rewritten to it |
| two Pages | Browse Pages opens the deck; search and labels keep mndsite's alphabetical Browse page. Both stay |
| site deck size | left as is (~240 KB, loaded once per visit) until sites grow |
| no relationship lines | they said nothing legible; Related in the panel and stepping through chips is the navigation. `runtime/lines.ts` removed |
| mndsite's reading cards stay apart | its collapsible section cards serve reading a page; the deck's chips serve moving round the site. Neither changes |


## Open questions

| Question | Notes |
|---|---|
| hues past four | darkened: hues 5–8 drawn .18 darker (`DARKER` in `render/theme.ts`), which lifts all eight to the first four's floor under colour-blindness simulation (the weak pair stays 210/290 in the dark themes). Darker is near-black in the light theme: keep, tune, or cap at four? |


## Known issues

| Issue | Notes |
|---|---|
| adapter tied to mndsite's DOM | `article.nextra-content`, `.nextra-toc`, `footer`, `--support-banner-height`, the container's right padding; recheck after each upstream patch |
| ingest warnings | `/about` links to `configuration.md`, `features/*.md`: ingest wants final routes, mndmap leaves those links as written |
| CRLF pages | fences are missed in files with CRLF line endings (marked normalises them, the locator does not) |
| mndsite fresh ingest | its reading-cards step needs `pages/` to exist; `scripts/shell.mjs` makes it (fixable in the copy now) |
| broken links in the site deck | not reported by `check` / `--strict` |
| stopping `npm run dev` | Ctrl+C stops both. Killing only the task can leave Next or the watcher (`node scripts/dev.mjs`) running; a leftover watcher keeps rebuilding `dist/try/build` and wipes a newer dev's build. Check for `dev.mjs` processes before starting |
| subpath hosting | the adapter adds Next's base path to routes and images; SVG links need `base` set |
| ingest on Windows | while Next runs, ingest's atomic rename can fail (EPERM, a file lock), leaving pages stale (a 500 when a component they import is gone); the next rebuild succeeds: touch a file in `src/`. A collided build leaves `dist/try/build` refused ("holds files mndmap did not write"): delete it |
| browser automation | click from the page (`el.click()`): Playwright's `click()` scrolls, which moves the reading position |


## Where to expand

| Direction | Ideas |
|---|---|
| **card sources** | headings (now); agent-proposed cards, reviewed |
| **card kinds** | system block (now); concept (a glossary); decision (context, choice, consequence); example (code and output); update (a feed post, for Trendly) |
| **relationships** | written links (labelled), mentions and page links (unlabelled), listed as Related, now; drawn, typed relations in their own dash, as mndflow does |
| **inside a card** | flows and code in the panel; a small drawing that comes forward as the card is approached; images |
| **presentations** | narrated paths through a deck (stops and steps, as mndflow's presentations); play / pause; a link to any step |
| **layouts** | tiles, rows or squarified, whichever gives every name room (now); a radial one for concepts; chosen by what the content is |
| **portability** | `mndmap.mount` and `--mm-*` tokens now; a web component; adapters for hosts other than mndsite |
| **back to mndflow** | which motions to port (window zoom, panel turn); a shared motion and token module |
