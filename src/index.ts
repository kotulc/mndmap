/** mndmap: decks of drawings played with motion. Read a deck file (or a Markdown page), then play it:
 *
 *    import "mndmap/style.css";
 *    import { Player, read } from "mndmap";
 *    <Player deck={read(text)} />
 *
 *  `read` throws a DeckError listing every problem; `Problems` shows them in the player's place.
 *
 *  The motion, for a host animating its own React Flow stage (docs/embedding.md, "Motion"):
 *  `frame`/`step` say what a place shows, `lights` how each item looks, `useMorph` moves shared
 *  nodes, `useCamera` frames each step, `LitLine` draws a lit line in, `useTouch` zooms by hand,
 *  `Caption` tells the stop under it.
 *
 *  The cards, for a host drawing its own tree of cards (docs/embedding.md, "Cards"): `table`.
 *
 *  Colormaps (`@mnd/glyphs`, re-exported so a host takes one package): `resolve`, `legend`, `tag`. */
export { check, DeckError, read, type Build, type Dash, type Deck, type Edge, type Layout, type Node, type Row, type Sketch, type Slide } from "./deck";
export { readPage } from "./page";
export { frame, step, type Frame, type Place, type Steps } from "./frame";
export { place, type Box, type Drawing, type Point, type Route } from "./layout";
export { drawn, pages, type PageOptions } from "./pages";
export { still } from "./still";
export { Player, type PlayerProps } from "./player/Player";
export { Problems } from "./player/Problems";
export { Caption, type CaptionProps } from "./player/Caption";
export { lights, type Light, type Lit } from "./lights";
export { useMorph } from "./player/motion";
export { useCamera } from "./player/camera";
export { useTouch } from "./player/touch";
export { follow, LitLine } from "./player/Line";
export { table } from "./cards/table";
export type { Entry, Tree } from "./cards/tree";
export {
  hue_of, ID_HUES, legend, paint_of, problems, resolve, tag, under,
  type Colormap, type ColormapBy, type ColormapFallback, type ColormapRule, type LegendRow, type Paint, type Subject,
} from "@mnd/glyphs";
