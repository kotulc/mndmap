/** mndmap: decks of drawings played with motion. Read a deck file (or a Markdown page), then play it:
 *
 *    import "mndmap/style.css";
 *    import { Player, read } from "mndmap";
 *    <Player deck={read(text)} />
 *
 *  `read` throws a DeckError listing every problem; `Problems` shows them in the player's place.
 *
 *  The motion, for a host animating its own React Flow stage (docs/advanced/embedding.md, "Motion"):
 *  `frame`/`step` say what a place shows, `lights` how each item looks, `follow` carries a line
 *  along as its ends move, `LitLine` draws a lit line in.
 *
 *  The cards, for a host drawing its own tree of cards (docs/advanced/embedding.md, "Cards"): `table`.
 *
 *  Colormaps (`@mnd/glyphs`, re-exported so a host takes one package): `resolve`, `legend`, `tag`. */
export { check, DeckError, read, type Build, type Dash, type Deck, type Edge, type Layout, type Link, type Node, type Row, type Sketch, type Slide } from "./deck";
export { readPage } from "./page";
export { placed } from "./cover";
export { gather, type Found } from "./cards/files";
export { VISUALS, type Visual } from "./cards/arrange";
export { where } from "./cards/live";
export { visual, type VisualOptions } from "./cards/visual";
export { read_system } from "../vendor/mnd-cards";
export { story, TEMPLATES, type Template } from "./story";
export { frame, step, type Frame, type Place, type Steps } from "./frame";
export { place, type Box, type Drawing, type Point, type Route } from "./layout";
export { drawn, pages, type PageOptions } from "./pages";
export { still, whole } from "./still";
export { Player, type PlayerProps } from "./player/Player";
export { Stack, type StackProps } from "./player/Stack";
export { Problems } from "./player/Problems";
export { Wipe } from "./player/Wipe";
export { lights, type Light, type Lit } from "./lights";
export { follow, LitLine } from "./player/Line";
export { table } from "./cards/table";
export type { Entry, Tree } from "./cards/tree";
export {
  hue_of, ID_HUES, is_status, legend, paint_of, problems, resolve, STATUS_ICON, status_of, tag, under,
  type Colormap, type ColormapBy, type ColormapFallback, type ColormapRule, type LegendRow, type Paint, type Status, type Subject,
} from "@mnd/glyphs";
