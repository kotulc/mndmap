# The mnd suite

**One visual communication suite: agents build, present and publish structured information,
and people read it on any screen.** This is the contract between mndmap, mndflow and mndsite
on the `unify-presentation` branches. mndmap's session leads it.


## Roles

| Project | Role | Ships |
|---|---|---|
| **mndmap** | the common visual platform: tokens, shell, cards, the deck format, the player and overview, stills | `mndmap` (git install), `mndmap/style.css` |
| **mndflow** | the modelling editor and the vocabulary; it writes decks and embeds mndmap's player | `@mnd/glyphs` (packed, vendored by mndmap) |
| **mndsite** | an agnostic static site publisher: page navigation plus the suite's cards, decks and overview | `npx github:kotulc/mndsite` |


## Dependencies

| From | On | How |
|---|---|---|
| mndmap | `@mnd/glyphs` | vendored tarball (`vendor/`), bundled |
| mndflow | `mndmap` | `github:kotulc/mndmap#unify-presentation` |
| mndsite | `mndmap` | `github:kotulc/mndmap#unify-presentation` |

- The dependencies run one way: glyphs → mndmap → the hosts. mndmap never imports a host.
- No shared `node_modules` and no `npm link` between the repos.


## One look

| Part | Rule |
|---|---|
| tokens | one set, `--mnd-*` (ground, surface, ink, dim, line, accent, hues; type scale; radii; spacing), in light and dark. The `--mm-*` tokens become aliases, then go |
| source | mndsite's current look is the base: mndflow and the player take it on |
| shell | a header (identity left, tools right), a side nav that is a drawer on narrow screens, a content area, an optional side panel that drops below or into a sheet on narrow screens |
| cards | one card for node, slide tile, page section and tray item: the same header, icon place, type and padding |
| vocabulary | roles, icons, heads, hues and dashes come only from `@mnd/glyphs` |
| fonts | one sans for prose and labels, one mono for code and ids, across all three |


## Screens

| Screen | Must |
|---|---|
| wide (landscape) | nav and panel beside the content |
| upright (portrait tablet) | nav as a drawer; the panel below the content |
| phone (≤ 480 px) | one column, touch: tap to pick, swipe between slides, no hover-only control, targets ≥ 40 px |

- mndsite's published sites and mndmap's player and app meet all three.
- mndflow uses the same shell and look; it need not work on a phone.
- Each is checked in a real browser at 1440×900, 820×1180 and 390×844, in both themes.


## Phases

| # | Work | Done when |
|---|---|---|
| 0 | mndflow embeds `Player` from git; mndmap takes glyphs 0.2.0; both other sessions send an inventory of their chrome (tokens, fonts, breakpoints, shell parts) | mndflow's s10sonnet tours play through mndmap |
| 1 | mndmap writes the token set and the shell from mndsite's look, and the one card | `mndmap/style.css` and `Shell` export, seen in all three screens |
| 2 | mndsite and mndflow take the tokens, shell and card; their own duplicates go | one look across the three, side by side |
| 3 | phones and touch in the player, overview and published sites | the screens table holds everywhere |
| 4 | polish and review: docs current, samples published | ready for the user's review; nothing merged to main |
