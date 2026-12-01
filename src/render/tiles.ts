/** A card's parts laid out to fill a space: a treemap in reading order, each part's area eased from
 *  how much it says. Layouts are tried (in rows and squarified, areas eased up to all equal) until
 *  every tile has room for its name and something under it, so no part is a sliver whatever the
 *  shape of the window; a box too small for its tiles is drawn as a tile itself. */

import { hierarchy, treemap, treemapSquarify, type HierarchyRectangularNode } from "d3-hierarchy";
import type { Box, Card, Deck } from "./blocks.js";


/** The gap between tiles, a box's padding and its title room, in pixels. */
const GAP = 10;
const PAD = 10;
const HEAD = 42;

/** The least a card weighs, in characters, and the powers weights are eased by, best first. */
const FLOOR = 240;
const EASES = [.5, .35, .2, .1, 0];

/** A tile's room: a letter and a line of its name, its edges and parts count across, its edges
 *  and what its name should leave below it down: for text or chips, or for both (and across,
 *  for chips to keep to a row). */
const LETTER = 8.4;
const NAME = 19;
const ACROSS = 36;
const COUNT = 32;
const DOWN = 56;
const BOTH = 96;
const CHIPS = 150;

/** The least a tile is wide, for its height. */
const STRIP = .55;

/** The share of the room its tightest tile needs that a layout must give to be taken at once, and
 *  to keep its boxes open. */
const GOOD = .95;
const TIGHT = .85;

/** The most boxes every choice of is tried; a scene with more keeps the rest closed. */
const MOST = 5;

/** A layout, the share of the room it needs its tightest tile has, and that tile. */
type Laid = { boxes: Map<string, Box>; score: number; worst: string };
type Node = HierarchyRectangularNode<string>;
type Tiling = (node: Node, x0: number, y0: number, x1: number, y1: number) => void;


/** The box of every part of `id` in a `w` by `h` space at the origin, and of the parts of those
 *  `boxed` that have room for them. */
export function tile(deck: Deck, id: string, boxed: Set<string>, w: number, h: number): Map<string, Box> {
  // Every choice of boxes to open, most tiles in view first
  const choices = [...boxed].slice(0, MOST).reduce<string[][]>((all, c) => [...all, ...all.map((a) => [...a, c])], [[]]);
  const shown = (open: string[]) => open.reduce((n, c) => n + deck.cards[c]!.kids.length, 0);
  choices.sort((a, b) => shown(b) - shown(a));
  for (const open of choices) {
    const out = best(deck, id, new Set(open), w, h);
    if (out.score >= TIGHT || !open.length) return out.boxes;
  }
  return new Map();
}


/** The first good layout, else the one whose tightest tile has most of the room it needs. */
function best(deck: Deck, id: string, boxed: Set<string>, w: number, h: number): Laid {
  let out: Laid = { score: -1, boxes: new Map(), worst: id };
  const tilings: Tiling[] = [treemapSquarify.ratio(1.2), rows(deck), treemapSquarify.ratio(1.9)];
  for (const ease of EASES) {
    for (const tiling of tilings) {
      const next = lay(deck, id, boxed, w, h, ease, tiling);
      if (next.score > out.score) out = next;
      if (out.score >= GOOD) return out;
    }
  }
  return out;
}

/** One layout, scored. */
function lay(deck: Deck, id: string, boxed: Set<string>, w: number, h: number, ease: number, tiling: Tiling): Laid {
  const open = (c: string) => c === id || boxed.has(c);
  const tree = hierarchy(id, (c) => (open(c) ? deck.cards[c]!.kids : undefined))
    .sum((c) => (open(c) ? 0 : Math.max(FLOOR, says(deck, c)) ** ease));
  const pad = (n: { depth: number }) => (n.depth ? PAD : 0);
  const laid = treemap<string>().tile(tiling).size([w, h])
    .paddingInner(GAP).paddingLeft(pad).paddingRight(pad).paddingBottom(pad)
    .paddingTop((n) => (n.depth ? HEAD : 0))(tree);

  const out: Laid = { boxes: new Map(), score: Infinity, worst: id };
  for (const n of laid.descendants().slice(1)) {
    const box = { x: n.x0, y: n.y0, w: n.x1 - n.x0, h: n.y1 - n.y0 };
    out.boxes.set(n.data, box);
    const has = n.children ? Infinity : room(deck, n.data, box.w, box.h);
    if (has < out.score) Object.assign(out, { score: has, worst: n.data });
  }
  return out;
}

/** A tiling in rows, in reading order, broken where the tightest tile gets the most room (and,
 *  among equals, where tiles are nearest square). */
function rows(deck: Deck): Tiling {
  return (node, x0, y0, x1, y1) => {
    const kids = node.children as Node[];
    const total = kids.reduce((n, k) => n + k.value!, 0);
    const sum = (a: number, b: number) => kids.slice(a, b).reduce((n, k) => n + k.value!, 0);
    const cost = (a: number, b: number) => {
      const h = (y1 - y0) * sum(a, b) / total;
      return kids.slice(a, b).reduce((worst, k) => {
        const w = (x1 - x0) * k.value! / sum(a, b);
        const has = k.children ? boxroom(k, w, h) : room(deck, k.data, w - GAP, h - GAP);
        return Math.max(worst, has < 1 ? 10 / Math.max(has, .01) : Math.abs(Math.log(w / h / 1.5)));
      }, 0);
    };

    // The best rows of the first n kids, from the best of fewer
    const bests = [{ cost: 0, from: 0 }];
    for (let n = 1; n <= kids.length; n++) {
      const tried = Array.from({ length: n }, (_, from) => ({ from, cost: Math.max(bests[from]!.cost, cost(from, n)) }));
      bests.push(tried.reduce((a, b) => (b.cost < a.cost ? b : a)));
    }
    const breaks = [kids.length];
    while (breaks[0]! > 0) breaks.unshift(bests[breaks[0]!]!.from);

    let y = y0;
    for (let r = 1; r < breaks.length; r++) {
      const [a, b] = [breaks[r - 1]!, breaks[r]!];
      const h = (y1 - y0) * sum(a, b) / total;
      let x = x0;
      for (const k of kids.slice(a, b)) {
        const w = (x1 - x0) * k.value! / sum(a, b);
        Object.assign(k, { x0: x, y0: y, x1: x + w, y1: y + h });
        x += w;
      }
      y += h;
    }
  };
}

/** The share of the room a tile needs that `w` by `h` gives it: across for its longest word, down
 *  for its name wrapped and a line or chips under it. */
function room(deck: Deck, id: string, w: number, h: number): number {
  const { title, kids, face, body } = deck.cards[id]!;
  const down = kids.length && (face || body) ? BOTH : DOWN;
  const word = Math.max(...title.split(/\s+/).map((s) => s.length)) * LETTER;
  const across = w - ACROSS - (kids.length ? COUNT : 0);
  const lines = Math.ceil(title.length * LETTER * 1.1 / Math.max(across, 20));
  return Math.min(across / word, down === BOTH ? w / CHIPS : 1, h / (down + lines * NAME), w / h / STRIP);
}

/** The share of the room a box needs for its tiles, about, that `w` by `h` gives it. */
function boxroom(node: Node, w: number, h: number): number {
  const n = node.children!.length;
  const cols = Math.min(n, Math.max(1, Math.floor((w - PAD * 2) / 160)));
  return Math.min(w / 160, (h - HEAD - PAD) / (Math.ceil(n / cols) * 110));
}

/** How many characters a card and everything in it says, counted once. */
const said = new WeakMap<Card, number>();
function says(deck: Deck, id: string): number {
  const card = deck.cards[id]!;
  const own = () => `${card.summary}${card.body}`.replace(/<[^>]+>/g, "").length;
  if (!said.has(card)) said.set(card, card.kids.reduce((n, k) => n + says(deck, k), own()));
  return said.get(card)!;
}
