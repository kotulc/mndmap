# Plan

**Handoff, 2026-11-30: the cards view is a set of scenes, one per page, folder or section, joined by one zoom; only pages and sections are cards; tiles show an excerpt with their sections.** What exists, how to pick it up, what comes next. The vision is in [VISION.md](VISION.md).


## Where we are

| Built | State |
|---|---|
| **cards view** (`--toggle`) | every page carries a **Page \| Cards** switch (top right, under the navbar); Cards fills the article column with the site's deck (`site.json`) at this page, in the site's colours and font; opens at the section being read, Esc zooms out to the folder and site; the address and sidebar follow the card in focus; the deck fills the window (no page scroll); leaving lands on the page and heading of the card in focus; remembered across pages |
| **page decks** | headings → cards, and only they are: lists and tables are a section's detail; relationships (links, mentions), listed in the panel as Related, not drawn (step 4); flowcharts and site maps drawn in the panel and in tiles; keys, swipe, hash per card |
| **site deck** (`--cards`) | `_assets/mndmap/site.html`: site → folders → pages → sections; Esc zooms out; page links listed as Related |
| **runtime** | one script: standalone diagram pages, or `mndmap.mount(el, deck, { start, signal, focused })` in a host page; colours from `--mm-*` tokens the host sets |
| **shell** | `mndsite/`: a copy of mndsite (from its `c797ebc`, updated to `c51867c` as a patch), committed here and ours to change; `mndsite.yaml` content is the try build. `npm run dev` installs its packages (once per lockfile), clears Next's cache, ingests and runs `next dev` on :7350; refuses to start while :7350 is taken |
| **scenes** | a card with pages or sections is a scene filling the stage (`runtime/scene.ts`); one without is lit in the scene that holds it, its text in the panel. Tiles (`render/tiles.ts`) are sized so names fit, with room for an excerpt and chips where a card has both; folders are boxes of tiles when there is room, else a tile of chips. Built scenes are kept until the window is resized |
| **zoom** | `runtime/camera.ts`: a window grows from the card's own tile, box or chip to the stage, and back; each scene moves as one rigid picture, so nothing shuffles or pops in. Between branches it goes out to what holds both, then in. Speeds: `ZOOM`, `HOP` in `runtime/deck.ts` |
| **going back** | Esc (Backspace, a click on the ground) returns to where the card was opened from by a click on the stage, else out one level (after a link, the panel or the arrow keys); only ever outward, so it always ends at the overview. Esc held, or Home, goes straight there |
| **panel** | Pages, Sections and Related; `page 3 of 9`, `section 4 of 6`; a section without sections is lit on the stage and told here in full. Under 980px wide it sits below the stage, which takes 66% of the height |
| flows, site map | Mermaid flowcharts; treemap of the site (```` ```sitemap ````) |
| not yet | tests (design still moving) |


## Picking it up

| | |
|---|---|
| branch | `dynamic-content-linking`, committed to `36554c0`; excerpts in tiles, going back, the portrait split and this handoff come after it |
| run | `npm install`, `npm run dev` (first run also installs `mndsite/`'s packages, ~30s), then `http://localhost:7350/about-original/`; one dev at a time |
| adapter | `mndsite/site/components/CardsView.jsx`: mndsite's side (theme mapping, hiding the page, footer and scroll, the switch, the address following the focus by shallow routing); the core stays host-free |
| ours in the copy | `mndsite.yaml` (`content: ../dist/try/build`) and `site/components/CardsView.jsx`; everything else is upstream's |
| upstream updates | read-only, as a patch: `git -C ../mndsite diff <at> HEAD \| git apply --directory=mndsite` (`<at>` is the commit in the shell row), then record the new commit here and in `scripts/shell.mjs` |
| samples | `about-original.md` (the target), `about.md` (rewritten by hand: a reference only), `site-map.md` |
| verified | headless Edge (Playwright, `channel: msedge`), on mndsite's docs, at 978×1500, 910×1400, 1138×1309, 1138×1728, 1440×900 and 820×1180: no name cut off or broken in any of the 45 scenes; every tile with text and sections shows both, save 4 at 820×1180; no zoom (353 clicked, each with Esc) starts or lands off its card; frames frozen mid-zoom show nothing moving by itself or appearing. Also interrupting, fast stepping, resizing, reduced motion, the standalone pages. 300 clicks inward undone by Esc in order; from all 200 cards, Esc reaches the overview. A clean clone with the uncommitted work installs, builds and passes `check docs`; `npm run dev` was not run from a clone. Not in Firefox |
| how to check | at rest, measure every tile of every scene at several window shapes; in motion, pause `getAnimations()` and set `currentTime`, as live screenshots are too slow to show a shuffle. Look at the frames too: counts miss what eyes catch. The scripts were throwaway, not in the repo |

**mndsite is copied in, decoupled.** `mndsite/` is mndmap's own copy for experimenting; edit it freely. The `../mndsite` checkout is a separate project: never touch it. Changes worth keeping there get proposed, not ported.


## Next

| # | Step | Done when |
|---|---|---|
| 0 | **check in Firefox**: the cards view and the sidebar following, where the React error was seen | no errors in Firefox |
| 1 | **mndsite's reading cards**: mndsite now has collapsible section cards of its own; decide how they and the deck relate | one story for "cards" across both |
| 2 | **content the cards miss**: JSX shows as text | every page's cards say what its text says |
| 3 | **scenes, rough edges**: in short, narrow windows (820×1180) a few tiles miss their text or sections; in portrait some of the overview's folders are chips, as many as fit being boxes; folders have no text of their own to excerpt; tiles with little to say stay part empty; a folder's tiles are arranged anew in its own scene (a fade, not a move); tables show two columns in a tile; the first zoom into a page can drop frames on the dev server | the overview reads at a glance in any window |
| 4 | **relationship lines**: no longer drawn (they said nothing legible); `runtime/lines.ts` is kept, unused. Decide what is drawn, when, and how | a reader can say what a line means |
| 5 | the open questions below, then tests once the shape holds | |


## Open questions

| Question | Notes |
|---|---|
| drawings in cards | flowcharts and site maps keep mndflow's look inside a themed deck, and a treemap is small in the panel; draw them from the host's tokens, larger? |
| a shown address, reloaded | the address follows the focus by shallow routing; reloading a folder's address opens mndsite's redirect to its first page, the site's its landing page (`landing_page`), in the view last chosen |
| lines through cards | if lines return (step 4): right-angled ones can cross the cards between their ends; route round them? |
| folder routes | `/updates` and `/features` are reported broken by mndmap, though mndsite now redirects folders to their first page |
| `cards` fence | with the cards view on every page, the fence is dropped; keep it for sites without a toggle? |
| `sitemap` fence | the overview is now a treemap of its own; does the fence (and `render/treemap.ts`) stay? |
| old part addresses | list items were cards at `#heading.item`; those addresses now open the page or the root. Redirect them to the heading? |
| hues past four | eight hues now, cycling; only the first four are validated for colour-blind separation |
| site deck size | 200 cards, ~226 KB (`site.json`), loaded once per visit; load a page's cards as it opens once sites grow |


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
| **card sources** | headings (now); agent-proposed cards, reviewed |
| **card kinds** | system block (now); concept (a glossary); decision (context, choice, consequence); example (code and output); update (a feed post, for Trendly) |
| **relationships** | written links (labelled), mentions and page links (unlabelled), listed as Related, now; drawn, typed relations in their own dash, as mndflow does |
| **inside a card** | flows and code in the panel; a small drawing that comes forward as the card is approached; images |
| **presentations** | narrated paths through a deck (stops and steps, as mndflow's presentations); play / pause; a link to any step |
| **layouts** | tiles, rows or squarified, whichever gives every name room (now); a radial one for concepts; chosen by what the content is |
| **portability** | `mndmap.mount` and `--mm-*` tokens now; a web component; adapters for hosts other than mndsite |
| **back to mndflow** | which motions to port (window zoom, panel turn); a shared motion and token module |
