# Vision

**mndmap plays presentations that move: decks of drawings, written as text, that explain a system
by moving its parts.** It is a React library on React Flow, a small static app that plays a deck
file anywhere, and (next) a CLI an agent writes and checks decks with. mndflow hands its
presentations to it for their motion.

| Part | Is |
|---|---|
| **deck** | a YAML file of slides (docs/format.md) |
| **slide** | one drawing (nodes, edges) and its builds, under a title and one line |
| **build** | one key press: items revealed, ringed, the camera eased to them, the line rewritten |
| **player** | the library's `Player`: plays a deck in any React page, rendered on a server too (mndsite embeds it) |
| **app** | the static player: opens any deck file by URL, runs from any folder or host |


## Principles

| Principle | In practice |
|---|---|
| movement carries meaning | a node kept across slides (same `id`) moves to its new place; only what is new fades in |
| one point at a time | a slide says one thing; builds add one thing each |
| text in, motion out | a deck is plain YAML an agent can write; the player decides how it moves |
| laid out or given | mndmap lays drawings out, or takes positions as given (how mndflow hands over its own) |
| the reader watches | keys step and play; nothing on the stage is dragged, panned or edited |
| portable | the app is static files; a deck is one file next to it or at any URL |


## Not this

- An editor or a slide designer: decks are written as text, by people or agents.
- Site cards: the cards view moved into mndsite (2026-12-03), where it belongs.
