---
title: The mnd suite
description: The contract between mndmap, mndflow and mndsite
status: draft
---

# The mnd suite

**One visual communication suite: agents build, present and publish structured information,
and people read it on any screen.** This is the contract between mndmap, mndflow and mndsite
on the `unify-presentation` branches. mndmap's session leads it.


## Roles

| Project | Role | Ships |
|---|---|---|
| **mndmap** | the common visual platform: tokens, shell, cards, the deck format, the motion (for any React Flow stage), the player and overview for hand-written decks, stills | `mndmap` (packed), `mndmap/style.css`, `mndmap/theme.css` |
| **mndflow** | the modelling editor and the vocabulary; a tour plays in the editor, which stays still round it (its own camera, mndmap's lights); **open as a deck** plays the same presentation in mndmap's `Player`, full screen (the user, 2026-12-13) | `@mnd/glyphs` (packed, vendored by mndmap) |
| **mndsite** | an agnostic static site publisher: page navigation plus the suite's cards, decks and overview | `npx github:kotulc/mndsite` |


## Dependencies

| From | On | How |
|---|---|---|
| mndmap | `@mnd/glyphs` | vendored tarball (`vendor/`), bundled |
| mndflow | `mndmap` | vendored tarball (`apps/web/vendor/`) |
| mndsite | `mndmap` | vendored tarball (`vendor/`) |

- Each tarball handed over has its own version (`0.4.0-unify.N`), so npm never reuses a cached
  copy.
- The dependencies run one way: glyphs → mndmap → the hosts. mndmap never imports a host.
- No shared `node_modules` and no `npm link` between the repos.


## One look

| Part | Rule |
|---|---|
| tokens | `mndmap/theme.css`: one set, `--mnd-*` (ground, surface, ink, dim, faint, accent; fill, raised, line, stroke, wash derived from ink over ground; identity hues `--mnd-id-1..8`; type scale `--mnd-text-xs..2xl`; radii; spacing; `--mnd-target`), in four themes picked on `<html>`: light (default), `.dark` or `data-theme="dark"`, `modern`, `neo`; with none picked, the reader's own. A host sets only `--mnd-hue`/`--mnd-sat` for its accent. The player's `--mm-*` follow them when present |
| source | mndsite's current look is the base: mndflow and the player take it on |
| shell | `.mnd-shell` > `.mnd-appbar` (`.mnd-identity`, `.mnd-where`, `.mnd-tools` of `.mnd-tool`), `.mnd-nav`, `.mnd-main`, `.mnd-panel`. Wide: nav, main, panel side by side; under 980px or upright: the panel below; under 768px: one column, the nav a drawer (`.mnd-open`). A host whose chrome is a framework's (Nextra) styles it to the tokens instead |
| cards | `.mnd-card`: an identity edge on the left (`.mnd-id-1..8`), a head (`.mnd-card-icon` left, `.mnd-card-title`, `.mnd-card-meta` right), `.mnd-card-body`; picked: `.mnd-picked` or `aria-current`/`aria-selected`. The whole border is the host's to encode (`--mnd-card-border`, `-width`, `-style`: mndflow's families, weights and dashes). Chips: `.mnd-chip` |
| vocabulary | roles, icons, heads, hues and dashes come only from `@mnd/glyphs` |
| fonts | `--mnd-sans` for prose and labels, `--mnd-mono` for code and ids; `--mnd-font` is the body's (mono only in `neo`) |
| sample | `samples/theme.html` on the dev server (`?theme=modern`): every part in every theme |


## Screens

| Screen | Must |
|---|---|
| wide (landscape) | nav and panel beside the content |
| upright (portrait tablet) | nav as a drawer; the panel below the content |
| phone (≤ 480 px) | one column, touch: tap to pick, swipe between slides, no hover-only control, targets ≥ `--mnd-target` (40px on touch): the control itself, or a hit area round a smaller-looking one (a chip, a link) |

- mndsite's published sites and mndmap's player and app meet all three.
- mndflow uses the same shell and look; it need not work on a phone.
- Each is checked in a real browser at 1440×900, 820×1180 and 390×844, in both themes.


## Phases

| # | Work | Done when |
|---|---|---|
| 0 | mndflow embeds `Player`; mndmap takes glyphs 0.2.0; both other sessions send an inventory of their chrome: done 2026-12-12 | mndflow's s10sonnet tours play through mndmap |
| 1 | mndmap writes the token set and the shell from mndsite's look, and the one card: done 2026-12-12 (CSS only: mndsite's chrome is Nextra's and its cards view vanilla JS) | `mndmap/theme.css` exported, seen in all three screens and four themes |
| 2 | mndsite and mndflow take the tokens, shell and card; their own duplicates go: done 2026-12-12 | one look across the three, side by side |
| 3 | phones and touch in the player, overview and published sites: done 2026-12-12 (swipe, pinch and double tap checked with real touch events in Edge; a physical phone is left) | the screens table holds everywhere |
| 4 | polish and review: done 2026-12-12, every host on mndmap 0.4.0-unify.41 | ready for the user's review; nothing merged to main |
