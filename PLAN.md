# Plan

**Handoff, 2026-11-27: every page has a cards view, in the site's own theme, inside an mndsite shell.** What exists, how to pick it up, what comes next. The vision is in [VISION.md](VISION.md).


## Where we are

| Built | State |
|---|---|
| **cards view** (`--toggle`) | every page carries a **Page \| Cards** switch (top right, under the navbar); Cards fills the article column with the page's deck, in the site's colours and font; opens at the section being read, closes to the card's heading, remembered across pages |
| **page decks** | headings → cards; inferred parts (term lists, numbered steps, labelled lists); mention lines (right-angled); card faces; flowcharts drawn inside cards; camera, panel, keys, swipe, hash per card |
| **site deck** (`--cards`) | `_assets/mndmap/site.html`: site → folders → pages → sections → parts; Esc zooms out; page links as lines |
| **runtime** | one script: standalone diagram pages, or `mndmap.mount(el, deck, { start, signal })` in a host page; colours from `--mm-*` tokens the host sets |
| **shell** | `npm run dev` exports mndsite's HEAD into `dist/shell`, links its `node_modules`, writes its own `mndsite.yaml` (content: the try build), syncs `site/components/`, ingests and runs `next dev` on :7350 |
| flows, site map | Mermaid flowcharts; treemap of the site (```` ```sitemap ````) |
| not yet | tests (design still moving); commits of the toggle work |


## Picking it up

| | |
|---|---|
| branch | `dynamic-content-linking`; the shell, toggle and line work is **uncommitted** |
| run | `npm install` here and in `../mndsite`, `npm run dev`, then `http://localhost:7350/about-original/` (shell) or `http://localhost:7342/build/_assets/mndmap/index.html` (gallery) |
| adapter | `site/components/CardsView.jsx`: mndsite's side (theme mapping, hiding the page, the switch); the core stays host-free |
| samples | `about-original.md` (the target), `about.md` (rewritten by hand: a reference only), `site-map.md` |
| verified | headless Edge (Playwright, `channel: msedge`): light and dark, 1440 and 820 wide, open at the section read, close to its heading, cross-page links stay in cards, no console errors |

**mndsite is a shell, read only.** Never edit `../mndsite`: it is worked on separately. The shell copies its last commit, so uncommitted mndsite work does not show until committed.


## Next

| # | Step | Done when |
|---|---|---|
| 1 | **mndsite's reading cards**: mndsite now has collapsible section cards of its own; decide how they and the deck relate | one story for "cards" across both |
| 2 | **content the cards miss**: MDX lines (`import …`, JSX) show as text; numbered-step titles clip | every page's cards say what its text says |
| 3 | **site deck or treemap**: compare the two in the shell; whether Esc from a page's root zooms out to the site | one is chosen |
| 4 | the open questions below, then tests once the shape holds | |


## Open questions

| Question | Notes |
|---|---|
| step titles | numbered items are whole sentences, clipped on blocks; "Step n" with the sentence as the face is the alternative |
| tables | a table is detail today; its first column as parts is possible but riskier |
| flows in cards | flowcharts keep mndflow's look inside a themed deck; draw them from the host's tokens too? |
| lines through cards | right-angled lines can cross the cards between their ends; route round them? |
| folder routes | `/updates` and `/features` (folders without an index) are reported broken; mndsite may route them |
| `cards` fence | with the cards view on every page, the fence is dropped; keep it for sites without a toggle? |
| site deck size | 392 cards, ~380 KB, all loaded at once; load a page's cards as it opens once sites grow |


## Known issues

| Issue | Notes |
|---|---|
| adapter tied to mndsite's DOM | `article.nextra-content`, `.nextra-toc`, the container's right padding; a layout change in mndsite can break the cards view |
| CRLF pages | fences are missed in files with CRLF line endings (marked normalises them, the locator does not) |
| mndsite fresh ingest | its reading-cards step needs `pages/` to exist; the shell makes it (mndsite's own fix to propose) |
| broken links in the site deck | not reported by `check` / `--strict` |
| stopping `npm run dev` | killing the task (not interrupting it) leaves Vite (:7342) and Next (:7350) running; stop the listeners |
| port 7343 | something else on this machine listens on `[::1]:7343`; the shell uses 7350 |
| browser automation | click from the page (`el.click()`): Playwright's `click()` scrolls, which moves the reading position |


## Where to expand

| Direction | Ideas |
|---|---|
| **card sources** | headings and lists (now); agent-proposed cards, reviewed |
| **card kinds** | system block and steps (now); concept (a glossary); decision (context, choice, consequence); example (code and output); update (a feed post, for Trendly) |
| **relationships** | written links (labelled), mentions and page links (unlabelled), drawn at right angles, now; typed relations drawn in their own dash, as mndflow does |
| **inside a card** | flows and code in the panel; a small drawing that comes forward as the card is approached; images |
| **presentations** | narrated paths through a deck (stops and steps, as mndflow's presentations); play / pause; a link to any step |
| **layouts** | grid (now); a flow layout for steps; a radial one for concepts; chosen by what the content is |
| **portability** | `mndmap.mount` and `--mm-*` tokens now; a web component; adapters for hosts other than mndsite |
| **back to mndflow** | which motions to port (layout morph, rising flight, line draw-in, panel turn); a shared motion and token module |
