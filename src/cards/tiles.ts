/** Cards laid out to fill a space, after mndsite's cards view: a treemap in reading order, each
 *  card's area eased from how much it says. Layouts are tried (in rows and squarified, areas eased up
 *  to all equal) until every tile has room for its name and something under it, so none is a sliver
 *  whatever the stage's shape; a box too small for its tiles is drawn as a tile itself. */
import { hierarchy, treemap, treemapSquarify, type HierarchyNode, type HierarchyRectangularNode } from "d3-hierarchy";
import type { Box } from "../layout";
import { arrange } from "./arrange";
import { words, type Tree } from "./tree";


// The gap between tiles, a box's padding and its title's room, in pixels
const GAP = 10;
const PAD = 10;
const HEAD = 42;

// A letter and a line of what a box says over its tiles, and the most lines of it
const SAID = 7.2;
const SAID_LINE = 21;
const SAID_MOST = 3;

// The least a card weighs, in characters, and the powers weights are eased by, best first
const FLOOR = 240;
const EASES = [.5, .35, .2, .1, 0];

// A tile's room: a letter and a line of its name, its edges across, and what its name should leave
// below it: for text or chips, or for both (and across, for chips to keep to a row)
const LETTER = 8.4;
const NAME = 19;
const ACROSS = 36;
const DOWN = 56;
const BOTH = 96;
const CHIPS = 150;

// The least a tile is wide, for its height
const STRIP = .55;

// The share of the room its tightest tile needs that a layout must give to be taken at once, and to
// keep its boxes open
const GOOD = .95;
const TIGHT = .85;

// The most boxes every choice of is tried; more are kept closed
const MOST = 5;

type Laid = { score: number; boxes: Map<string, Box> };
type Tiling = (node: HierarchyRectangularNode<string>, x0: number, y0: number, x1: number, y1: number) => void;


/** The box of every card `id` holds in a `w` by `h` space at the origin, and of those held in turn by
 *  each one with room for them and what they say. */
export function tile(of: Tree, id: string, w: number, h: number): Map<string, Box> {
  if (of.visual && id === of.root) return arrange(of, of.visual, w, h);
  const boxed = kids(of, id).filter((k) => kids(of, k).length);

  // Every choice of boxes to open, most tiles in view first
  const choices = boxed.slice(0, MOST).reduce<string[][]>((all, c) => [...all, ...all.map((a) => [...a, c])], [[]]);
  const shown = (open: string[]) => open.reduce((n, c) => n + kids(of, c).length, 0);
  choices.sort((a, b) => shown(b) - shown(a));
  for (const open of choices) {
    const out = best(of, id, new Set(open), w, h);
    if (!open.length || out.score >= TIGHT && open.every((c) => kids(of, c).every((k) => reads(of, k, out.boxes.get(k)!)))) return out.boxes;
  }
  return new Map();
}


/** The first good layout, else the one whose tightest tile has most of the room it needs. */
function best(of: Tree, id: string, open: Set<string>, w: number, h: number): Laid {
  let out: Laid = { score: -Infinity, boxes: new Map() };
  const tilings: Tiling[] = [treemapSquarify.ratio(1.2), rows(of), treemapSquarify.ratio(1.9)];
  for (const ease of EASES) {
    for (const tiling of tilings) {
      const next = lay(of, id, open, w, h, ease, tiling);
      if (next.score > out.score) out = next;
      if (out.score >= GOOD) return out;
    }
  }
  return out;
}


/** One layout, scored by the share of the room its tightest tile has. */
function lay(of: Tree, id: string, boxed: Set<string>, w: number, h: number, ease: number, tiling: Tiling): Laid {
  const open = (c: string) => c === id || boxed.has(c);
  const sized = hierarchy(id, (c) => open(c) ? kids(of, c) : undefined)
    .sum((c) => open(c) ? 0 : Math.max(FLOOR, says(of, c)) ** ease);
  const pad = (n: HierarchyNode<string>) => n.depth ? PAD : 0;
  const laid = treemap<string>().tile(tiling).size([w, h])
    .paddingInner(GAP).paddingLeft(pad).paddingRight(pad).paddingBottom(pad)
    .paddingTop((n) => n.depth ? head(of, n.data, n.x1 - n.x0).h : 0)(sized);

  const out: Laid = { boxes: new Map(), score: Infinity };
  for (const n of laid.descendants().slice(1)) {
    const box = { x: n.x0, y: n.y0, w: n.x1 - n.x0, h: n.y1 - n.y0 };
    out.boxes.set(n.data, box);
    if (!n.children) out.score = Math.min(out.score, room(of, n.data, box.w, box.h));
  }
  return out;
}


/** A tiling in rows, in reading order, broken where the tightest tile gets the most room (and, among
 *  equals, where tiles are nearest square). */
function rows(of: Tree): Tiling {
  return (node, x0, y0, x1, y1) => {
    const held = node.children ?? [];
    const sum = (a: number, b: number) => held.slice(a, b).reduce((n, k) => n + k.value!, 0);
    const total = sum(0, held.length);
    const cost = (a: number, b: number) => {
      const h = (y1 - y0) * sum(a, b) / total;
      return held.slice(a, b).reduce((worst, k) => {
        const w = (x1 - x0) * k.value! / sum(a, b);
        const has = k.children ? boxroom(of, k, w, h) : room(of, k.data, w - GAP, h - GAP);
        return Math.max(worst, has < 1 ? 10 / Math.max(has, .01) : Math.abs(Math.log(w / h / 1.5)));
      }, 0);
    };

    // The best rows of the first n, from the best of fewer
    const bests = [{ cost: 0, from: 0 }];
    for (let n = 1; n <= held.length; n++) {
      const tried = Array.from({ length: n }, (_, from) => ({ from, cost: Math.max(bests[from]!.cost, cost(from, n)) }));
      bests.push(tried.reduce((a, b) => b.cost < a.cost ? b : a));
    }
    const breaks = [held.length];
    while (breaks[0]! > 0) breaks.unshift(bests[breaks[0]!]!.from);

    let y = y0;
    for (let r = 1; r < breaks.length; r++) {
      const [a, b] = [breaks[r - 1]!, breaks[r]!];
      const h = (y1 - y0) * sum(a, b) / total;
      let x = x0;
      for (const k of held.slice(a, b)) {
        const w = (x1 - x0) * k.value! / sum(a, b);
        Object.assign(k, { x0: x, y0: y, x1: x + w, y1: y + h });
        x += w;
      }
      y += h;
    }
  };
}


/** The share of the room a tile needs that `w` by `h` gives it: across for its longest word, down for
 *  its name wrapped and a line or chips under it. */
function room(of: Tree, id: string, w: number, h: number): number {
  const { title, kids: held, said } = of.entries.get(id)!;
  const both = held.length > 0 && !!said;
  const word = Math.max(1, ...title.split(/\s+/).map((s) => s.length)) * LETTER;
  const across = w - ACROSS;
  const lines = Math.ceil(title.length * LETTER * 1.1 / Math.max(across, 20));
  return Math.min(across / word, both ? w / CHIPS : 1, h / ((both ? BOTH : DOWN) + lines * NAME), w / h / STRIP);
}


/** The share of the room a box needs for its tiles, about, that `w` by `h` gives it. */
function boxroom(of: Tree, node: HierarchyNode<string>, w: number, h: number): number {
  const n = node.children!.length;
  const cols = Math.min(n, Math.max(1, Math.floor((w - PAD * 2) / 160)));
  return Math.min(w / 160, (h - head(of, node.data, w).h - PAD) / (Math.ceil(n / cols) * 110));
}


/** Whether a tile has room for all it says, about, at its smallest easy size. */
function reads(of: Tree, id: string, { w, h }: Box): boolean {
  const lines = Math.ceil(words(of.entries.get(id)!).length * SAID / Math.max(w - ACROSS, 20));
  return h >= HEAD + (lines + 1) * SAID_LINE;
}


/** The head of a box `w` wide: its height, and the lines of it what the card says is cut to. */
export function head(of: Tree, id: string, w: number): { h: number; lines: number } {
  const said = words(of.entries.get(id)!).length * SAID / Math.max(w - ACROSS, 20);
  const lines = Math.min(SAID_MOST, Math.ceil(said));
  return { h: HEAD + lines * SAID_LINE, lines };
}


/** How many characters a card and everything in it says. */
function says(of: Tree, id: string): number {
  return kids(of, id).reduce((n, k) => n + says(of, k), words(of.entries.get(id)!).length);
}


/** The cards `id` holds. */
function kids(of: Tree, id: string): string[] {
  return of.entries.get(id)!.kids;
}
