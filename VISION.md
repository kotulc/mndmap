# Vision

**mndmap plays presentations that move: decks of drawings, written as text, that explain a system
by moving its parts.** A Markdown page is the source: read, it is a page with figures; played, its
sections are slides. It is a React library on React Flow, a small static app that plays a deck
anywhere, and a CLI that checks decks and draws them for a site. mndflow opens its presentations
in it as decks, its diagrams given drawings, for a focused telling away from the editor.

| Part | Is |
|---|---|
| **deck** | a Markdown page: sections are slides, ```` ```mndmap ```` blocks their drawings (docs/configure/format.md); or a YAML file of slides, for generated decks |
| **slide** | one drawing (nodes, edges) and its builds, under a title and one line |
| **slide of cards** | a slide whose sections are cards tiled to fill the stage, each opening into those it holds (after mndsite's cards view), in one look shared with mndsite |
| **build** | one key press: items revealed, ringed, the camera eased to them, the line rewritten |
| **player** | the library's `Player`: plays a deck full screen, or shows it as an overview of slide tiles beside a panel (after mndsite's cards view), in any React page, rendered on a server too (mndsite embeds it) |
| **app** | the static player: opens any deck file by URL, runs from any folder or host |
| **suite** | the one look mndmap, mndsite and mndflow share: tokens, four themes, the card, the chip and the side panel (`mndmap/theme.css`, docs/suite.md) |
| **pages** | a deck as a Markdown folder mndsite builds: an overview of slides as cards, a page per slide, its frames as stills (docs/advanced/pages.md); decks publish as sites, mndsite the shell |


## Principles

| Principle | In practice |
|---|---|
| movement carries meaning | a node kept across slides (same `id`) moves to its new place; only what is new fades in |
| one point at a time | a slide says one thing; builds add one thing each |
| text in, motion out | a deck is plain YAML an agent can write; the player decides how it moves |
| laid out or given | mndmap lays drawings out, or takes positions as given (how mndflow hands over its own) |
| the reader watches | keys, buttons and swipes step and play; a click on a card looks closer, a pinch zooms; nothing on the stage is dragged or edited |
| any screen | wide, upright and phone: a drawing turns to fit, targets fit a finger |
| portable | the app is static files; a deck is one file next to it or at any URL |


## Not this

- An editor or a slide designer: decks are written as text, by people or agents.
- Site cards: the cards view moved into mndsite (2026-12-03), where it belongs.
