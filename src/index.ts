/** mndmap: decks of drawings played with motion. Read a deck file, then play it:
 *
 *    import "mndmap/style.css";
 *    import { Player, read } from "mndmap";
 *    <Player deck={read(text)} />
 *
 *  `read` throws a DeckError listing every problem; `Problems` shows them in the player's place. */
export { DeckError, read, type Build, type Deck, type Edge, type Kind, type Node, type Slide } from "./deck";
export { frame, step, type Frame, type Place } from "./frame";
export { place, type Box, type Drawing, type Point, type Route } from "./layout";
export { Player, type PlayerProps } from "./player/Player";
export { Problems } from "./player/Problems";
