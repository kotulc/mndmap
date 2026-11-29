# Plan

**Handoff, 2026-11-29: every page has a cards view of the whole site, in the site's own theme; the address and sidebar follow the card in focus; mndsite now runs from mndmap's own copy (`mndsite/`), decoupled from the mndsite repo.** What exists, how to pick it up, what comes next. The vision is in [VISION.md](VISION.md).


## Where we are

| Built | State |
|---|---|
| **cards view** (`--toggle`) | every page carries a **Page \| Cards** switch (top right, under the navbar); Cards fills the article column with the site's deck (`site.json`) at this page, in the site's colours and font; opens at the section being read, Esc zooms out to the folder and site; the address and sidebar follow the card in focus; the deck fills the window (no page scroll); leaving lands on the page and heading of the card in focus; remembered across pages |
| **page decks** | headings → cards; inferred parts (term lists, numbered steps, labelled lists); mention lines (right-angled); card faces; flowcharts and site maps drawn inside cards; camera, panel, keys, swipe, hash per card |
| **site deck** (`--cards`) | `_assets/mndmap/site.html`: site → folders → pages → sections → parts; Esc zooms out; page links as lines |
| **runtime** | one script: standalone diagram pages, or `mndmap.mount(el, deck, { start, signal, focused })` in a host page; colours from `--mm-*` tokens the host sets |
| **shell** | `mndsite/`: a copy of mndsite (from its `c797ebc`, updated to `c51867c` as a patch), committed here and ours to change; `mndsite.yaml` content is the try build. `npm run dev` installs its packages (once per lockfile), clears Next's cache, ingests and runs `next dev` on :7350; refuses to start while :7350 is taken |
| flows, site map | Mermaid flowcharts; treemap of the site (```` ```sitemap ````) |
| not yet | tests (design still moving); a commit of this work |


## Picking it up

| | |
|---|---|
| branch | `dynamic-content-linking`; everything since `3378012` is **uncommitted**, including `mndsite/` (~116 new files) |
| run | `npm install`, `npm run dev` (first run also installs `mndsite/`'s packages, ~30s), then `http://localhost:7350/about-original/`; one dev at a time |
| adapter | `mndsite/site/components/CardsView.jsx`: mndsite's side (theme mapping, hiding the page, footer and scroll, the switch, the address following the focus by shallow routing); the core stays host-free |
| ours in the copy | `mndsite.yaml` (`content: ../dist/try/build`) and `site/components/CardsView.jsx`; everything else is upstream's |
| upstream updates | read-only, as a patch: `git -C ../mndsite diff <at> HEAD \| git apply --directory=mndsite` (`<at>` is the commit in the shell row), then record the new commit here and in `scripts/shell.mjs` |
| samples | `about-original.md` (the target), `about.md` (rewritten by hand: a reference only), `site-map.md` |
| verified | headless Edge (Playwright, `channel: msedge`): light and dark, 1440×900, 1280×680 and 820 wide; open at the section read, close to its heading; Esc out to the site and into another page with the address and sidebar following; Page from another page's card lands there; `/` lands on About; no console errors. Not in Firefox (the cached Playwright doesn't match it) |

**mndsite is copied in, decoupled.** `mndsite/` is mndmap's own copy for experimenting; edit it freely. The `../mndsite` checkout is a separate project: never touch it. Changes worth keeping there get proposed, not ported.


## Next

| # | Step | Done when |
|---|---|---|
| 0 | **commit and check in Firefox**: commit this work (with `mndsite/`); confirm the cards view and the sidebar following in Firefox, where the React error was seen | committed; no errors in Firefox |
| 1 | **mndsite's reading cards**: mndsite now has collapsible section cards of its own; decide how they and the deck relate | one story for "cards" across both |
| 2 | **content the cards miss**: MDX lines (`import …`, JSX) show as text; numbered-step titles clip | every page's cards say what its text says |
| 3 | **site deck or treemap**: the site deck now backs the cards view; does the treemap stay (a `sitemap` card), and should drawings in cards take the host's theme? | one is chosen |
| 4 | the open questions below, then tests once the shape holds | |


## Open questions

| Question | Notes |
|---|---|
| step titles | numbered items are whole sentences, clipped on blocks; "Step n" with the sentence as the face is the alternative |
| tables | a table is detail today; its first column as parts is possible but riskier |
| drawings in cards | flowcharts and site maps keep mndflow's look inside a themed deck, and a treemap is small in the panel; draw them from the host's tokens, larger? |
| a shown address, reloaded | the address follows the focus by shallow routing; reloading a folder's address opens mndsite's redirect to its first page, the site's its landing page (`landing_page`), in the view last chosen |
| lines through cards | right-angled lines can cross the cards between their ends; route round them? |
| folder routes | `/updates` and `/features` are reported broken by mndmap, though mndsite now redirects folders to their first page |
| `cards` fence | with the cards view on every page, the fence is dropped; keep it for sites without a toggle? |
| site deck size | 394 cards, ~360 KB (`site.json`), loaded once per visit; load a page's cards as it opens once sites grow |


## Known issues

| Issue | Notes |
|---|---|
| adapter tied to mndsite's DOM | `article.nextra-content`, `.nextra-toc`, `footer`, `--support-banner-height`, the container's right padding; recheck after each upstream patch |
| ingest warnings | `/about` links to `configuration.md`, `features/*.md`: ingest wants final routes, mndmap leaves those links as written |
| CRLF pages | fences are missed in files with CRLF line endings (marked normalises them, the locator does not) |
| mndsite fresh ingest | its reading-cards step needs `pages/` to exist; `scripts/shell.mjs` makes it (fixable in the copy now) |
| broken links in the site deck | not reported by `check` / `--strict` |
| stopping `npm run dev` | Ctrl+C stops both. Killing only the task can leave Next or the watcher (`node scripts/dev.mjs`) running; a leftover watcher keeps rebuilding `dist/try/build` and wipes a newer dev's build. Check for `dev.mjs` processes before starting |
| subpath hosting | `site.json` links are root-absolute (`/about/`); the adapter routes HTML links through Next (adding its base path), but images and SVG links need `base` set when the site is served under a subpath |
| ingest on Windows | while Next runs, ingest's atomic rename of `pages/index.mdx` can fail (EPERM, a file lock); the next rebuild succeeds. A collided build leaves `dist/try/build` refused ("holds files mndmap did not write"): delete it |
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
