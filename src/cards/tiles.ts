/** `cards`: cards of one size in reading order, as tall as the one with the most to say needs, each with the cards
 *  it holds as small ones inside it, where there is room for their names. */
import type { Box } from "../layout";
import { arrange, grid, within } from "./arrange";
import { words, type Tree } from "./tree";


// A box's title's room, its edges across, and a letter and a line of what it says, and the most lines of it
const HEAD = 42;
const ACROSS = 36;
const SAID = 7.2;
const SAID_LINE = 21;
const SAID_MOST = 3;

// The widest a card is drawn, the shape of the tallest with none inside it, the room under its words, and how tall a card
// inside one is
const WIDE = 460;
const SHAPE = 1.1;
const UNDER = 34;
const LOW = 88;


/** The box of every card `id` holds in a `w` by `h` space at the origin, and of those held in turn by
 *  each one with room for them. */
export function tile(of: Tree, id: string, w: number, h: number): Map<string, Box> {
  if (of.visual && id === of.root) return arrange(of, of.visual, w, h);
  const ids = of.entries.get(id)!.kids;
  const need = (k: string, cw: number) => within(of, k, { x: 0, y: 0, w: cw, h: Infinity }, LOW).tall || Math.min(cw / SHAPE, HEAD + UNDER + lines(of, k, cw) * SAID_LINE);
  // In a card that is open they stand under its words
  const out = grid(ids, w, h, { wide: WIDE, high: id !== of.root, tall: (cw) => Math.max(...ids.map((k) => need(k, cw))) });
  for (const k of ids) for (const [inner, box] of within(of, k, out.get(k)!, LOW).boxes) out.set(inner, box);
  return out;
}


/** The head of a box `w` wide: its height, and the lines of it what the card says is cut to. */
export function head(of: Tree, id: string, w: number): { h: number; lines: number } {
  const shown = Math.min(SAID_MOST, lines(of, id, w));
  return { h: HEAD + shown * SAID_LINE, lines: shown };
}


/** How many lines all a card says takes, about, in a box `w` wide. */
function lines(of: Tree, id: string, w: number): number {
  return Math.ceil(words(of.entries.get(id)!).length * SAID / Math.max(w - ACROSS, 20));
}
