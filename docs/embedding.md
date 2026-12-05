# Embedding a deck

**A page plays a deck with the `Player` component, one stylesheet and a deck file's text.** The
contract below is agreed with mndsite (2026-12-04), which embeds decks in site pages.

```jsx
import "mndmap/style.css";
import { DeckError, Player, Problems, read } from "mndmap";

export default function Deck({ source }) {
  try {
    return <div style={{ height: 480 }}><Player deck={read(source)} /></div>;
  } catch (e) {
    if (e instanceof DeckError) return <Problems problems={e.problems} />;
    throw e;
  }
}
```

## Install

| | |
|---|---|
| from git | `npm i github:kotulc/mndmap#<tag>`: `prepare` builds the library on install |
| peers | `react` and `react-dom` 18, the page's own |
| dependencies | `@xyflow/react`, `js-yaml`, `@dagrejs/dagre`, `d3-shape`, left external for the page's bundler |
| module | ESM only |

## The package

| Import | Is |
|---|---|
| `mndmap` | `read`, `DeckError`, `Player`, `Problems`, and the pieces they use (`frame`, `step`, `place`) with their types |
| `mndmap/style.css` | everything the player needs: React Flow's base (under `.react-flow`) and the player's (under `.mm-player`) |

## The Player

| Prop | Default | Means |
|---|---|---|
| `deck` | (required) | a deck from `read(text)` |
| `start` | 1 | the slide it opens at |
| `hash` | `false` | keep the slide in the address's hash (`#3`), as the standalone app does |
| `focus` | `false` | take the keyboard's focus on mount, as the standalone app does |

- **Size**: it fills its container; the page sets the height.
- **Keys**: only while it has the focus (a click or Tab gives it). It handles →, Space, ←,
  Backspace, Home, End and P, and calls `preventDefault` on each, so the page's own shortcuts
  (which skip handled events) never fire for them; unfocused, it takes no key.
- **Server rendering**: renders on a server (`renderToString`) without touching `window` or
  `document`; motion, the camera and the reader's motion setting start when it mounts.
- **Colours**: tokens under `.mm-player`, which a page may set: `--mm-ground`, `--mm-fill`,
  `--mm-line`, `--mm-ink`, `--mm-dim`, `--mm-accent`, `--mm-font`.

## A deck that does not read

`read` throws a `DeckError` whose `problems` list each problem by its place
(`slides[0]: edge a->b names no node "b"`, `yaml: …` for a syntax error). Show them with
`Problems` instead of letting the page fail.
