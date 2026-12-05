# Deck format

**A deck is a YAML file of slides; a slide is one drawing and the builds that reveal it, one key
press each.** Draft, 2026-12-05: the shape is still moving.

```yaml
title: How mndsite builds
pace: 1.7                       # seconds between builds while playing; 0 waits for a key
slides:
  - title: One file configures it
    text: Only the title is required.
    layout: right               # right or down; leave out when every node has `at`
    nodes:
      - { id: yaml, label: mndsite.yaml, kind: file }
      - { id: config, label: Config }
    edges:
      - { from: yaml, to: config, label: load_config }
    builds:
      - show: [yaml]
        text: mndsite.yaml holds every setting.
      - show: [config, yaml->config]
        mark: [config]
        text: load_config fills each unset key with a default.
```

| Key | On | Required | Means |
|---|---|---|---|
| `title` | deck, slide | yes | the deck's name; the slide's one point |
| `nodes`, `edges`, `layout` | deck | no | the deck's drawing: placed once, for slides that `use` it |
| `use` | slide | no | `all`, or ids of the deck's nodes this slide draws, at their places; the deck's edges between them come along |
| `pace` | deck | no | seconds between builds while playing; default 1.7; `0` only moves on a key |
| `text` | slide, build | no | one line: under the slide's title as it opens, then each build's |
| `layout` | slide | no | `right` (default) or `down`: mndmap lays the drawing out in layers |
| `nodes` | slide | no | `id`, `label` (default: the id), `kind` (`box`, `file`, `actor`, `note`), `at: [x, y]`; on a slide that `use`s the deck's drawing, added beside it and each needs `at` |
| `edges` | slide | no | `from`, `to`, `label`; its id is `from->to` |
| `builds` | slide | no | in order; each names items by id |
| `show` | build | no | items revealed from this build on; until then they are hidden |
| `mark` | build | no | items ringed while this build is current |
| `focus` | build | no | items the camera fits; without it the camera holds while what the build shows or marks is in view, else fits the slide's shown items |

## How it plays

| Moment | What moves |
|---|---|
| a slide opens | nodes it shares with the last slide (same `id`) move and resize to their new place, their edges bending with them; the rest fade out or in; the camera eases to the new view |
| a build | its items fade in, its marks ring, the camera stays (or eases to its focus), its text replaces the line |
| → or Space | the next build, else the next slide; ← goes back the same way (while the player has the focus) |
| P | play: a build every `pace` seconds, to the end |

## Drawings

- **One drawing or many**: a slide has its own drawing, or draws part of the deck's (`use`). Slides
  on the deck's drawing keep every node where it is; opening a box is the box leaving and its parts
  arriving (`samples/mndflow-shop.deck.yaml`).
- **Laid out**: without `at`, mndmap places nodes in layers along the edges (`layout`); each edge
  is routed round the nodes between its ends, with room kept for its label, and ends in an arrow.
- **Given**: with `at` on every node, the drawing is placed as written; edges run straight from
  node to node. A host (mndflow) hands over the same shape built from its own projection.
