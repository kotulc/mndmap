/** The visuals: ways to arrange one set of cards on a slide, by the slide's `layout`. Each gives every
 *  card its box and nothing else, so a card looks and opens the same in all of them, and a slide goes
 *  from one to another by one word (docs/visuals.md). `cards`, the treemap, is `tiles.ts`. */
import type { Box } from "../layout";
import type { Tree } from "./tree";

/** `grid`, cards of equal rank; `steps`, in order, an arrow between; `compare`, side by side, what
 *  they hold lined up in rows; `layers`, one on another; `numbers`, a figure each. */
export const VISUALS = ["grid", "steps", "compare", "layers", "numbers"] as const;
export type Visual = typeof VISUALS[number];

// The gap between cards, the gap an arrow is drawn in, and a box's padding
const GAP = 12;
const ARROW = 34;
const PAD = 10;

// A box's head: its name, and each line of what it says
const HEAD = 42;
const LINE = 21;
const LETTER = 7.2;

// The least a card is wide, the shape a card likes best (across for one down), and the least height
// a layer shows what it holds in, a card's own under it
const NARROW = 150;
const SHAPE = 1.5;
const DEEP = 128;
const HELD = 58;


/** The box of every card the slide holds, and of the cards in those that show theirs, in `w` by `h`. */
export function arrange(of: Tree, visual: Visual, w: number, h: number): Map<string, Box> {
  const ids = of.entries.get(of.root)!.kids;
  if (visual === "compare") return compare(of, ids, w, h);
  if (visual === "layers") return layers(of, ids, w, h);
  if (visual === "steps") return steps(ids, w, h);
  return grid(ids, w, h, visual === "numbers" ? 1.3 : SHAPE);
}


/** Rows of equal cards, in the count of columns that keeps them nearest `shape` and leaves the fewest
 *  places empty; no taller than their width needs. */
function grid(ids: string[], w: number, h: number, shape: number, gap = GAP): Map<string, Box> {
  const n = ids.length;
  const size = (cols: number) => {
    const rows = Math.ceil(n / cols);
    const cw = (w - gap * (cols - 1)) / cols;
    return { cols, rows, cw, ch: Math.min((h - gap * (rows - 1)) / rows, cw / shape * 1.35) };
  };
  const cost = (s: ReturnType<typeof size>) => Math.abs(Math.log(s.cw / s.ch / shape))
    + (s.cols * s.rows - n) * .2 + (s.cw < NARROW && s.cols > 1 ? 5 : 0) + (1 - s.cw * s.ch * n / (w * h)) * 1.5;
  const { cols, rows, cw, ch } = Array.from({ length: n }, (_, i) => size(i + 1)).reduce((a, b) => cost(b) < cost(a) ? b : a);
  const top = (h - rows * ch - gap * (rows - 1)) / 2;
  return new Map(ids.map((id, i) => [id, { x: (i % cols) * (cw + gap), y: top + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }]));
}


/** One row where each card has room, else one column on an upright stage, else rows read like text. */
function steps(ids: string[], w: number, h: number): Map<string, Box> {
  const n = ids.length;
  const cw = (w - ARROW * (n - 1)) / n;
  if (cw >= NARROW) {
    const ch = Math.min(h, Math.max(cw * 1.15, 200));
    return new Map(ids.map((id, i) => [id, { x: i * (cw + ARROW), y: (h - ch) / 2, w: cw, h: ch }]));
  }
  const ch = (h - ARROW * (n - 1)) / n;
  if (h > w && ch >= 60) return new Map(ids.map((id, i) => [id, { x: 0, y: i * (ch + ARROW), w, h: ch }]));
  return grid(ids, w, h, SHAPE, ARROW);
}


/** A column each, the heads one height and the cards they hold in rows across them; stacked where a
 *  column would be too narrow to read. */
function compare(of: Tree, ids: string[], w: number, h: number): Map<string, Box> {
  const cw = (w - GAP * (ids.length - 1)) / ids.length;
  if (cw < NARROW) return grid(ids, w, h, SHAPE);
  const held = ids.map((id) => of.entries.get(id)!.kids);
  const rows = Math.max(...held.map((k) => k.length));
  const head = Math.max(...ids.map((id) => told(of, id, cw)));
  const rh = Math.min(rows ? (h - head - PAD - GAP * (rows - 1)) / rows : 0, 190);
  if (!rows || rh < HELD) return grid(ids, w, h, SHAPE);
  const out = new Map<string, Box>();
  const ch = head + rows * rh + GAP * (rows - 1) + PAD;
  const top = (h - ch) / 2;
  ids.forEach((id, i) => {
    const x = i * (cw + GAP);
    out.set(id, { x, y: top, w: cw, h: ch });
    held[i]!.forEach((k, r) => out.set(k, { x: x + PAD, y: top + head + r * (rh + GAP), w: cw - PAD * 2, h: rh }));
  });
  return out;
}


/** A band each, across the whole stage, the first on top; what a band holds in a row on it, where
 *  every band has room. */
function layers(of: Tree, ids: string[], w: number, h: number): Map<string, Box> {
  const bh = Math.min((h - GAP * (ids.length - 1)) / ids.length, 200);
  const top = (h - bh * ids.length - GAP * (ids.length - 1)) / 2;
  const out = new Map<string, Box>();
  const room = (id: string) => {
    const n = of.entries.get(id)!.kids.length;
    return !n || bh >= DEEP && bh - told(of, id, w) - PAD >= HELD && (w - PAD * 2 - GAP * (n - 1)) / n >= NARROW * .8;
  };
  const open = ids.every(room);
  ids.forEach((id, i) => {
    const y = top + i * (bh + GAP);
    out.set(id, { x: 0, y, w, h: bh });
    const held = of.entries.get(id)!.kids;
    const kw = (w - PAD * 2 - GAP * (held.length - 1)) / Math.max(1, held.length);
    const head = told(of, id, w);
    if (!open) return;
    held.forEach((k, j) => out.set(k, { x: PAD + j * (kw + GAP), y: y + head, w: kw, h: bh - head - PAD }));
  });
  return out;
}


/** The arrows between steps: at the middle of each gap, pointing on; none where a row ends. */
export function arrows(ids: string[], places: Map<string, Box>): { x: number; y: number; down: boolean }[] {
  return ids.slice(1).flatMap((id, i): { x: number; y: number; down: boolean }[] => {
    const [a, b] = [places.get(ids[i]!)!, places.get(id)!];
    if (Math.abs(a.y - b.y) < 1) return [{ x: (a.x + a.w + b.x) / 2, y: a.y + a.h / 2, down: false }];
    return Math.abs(a.x - b.x) < 1 ? [{ x: a.x + a.w / 2, y: (a.y + a.h + b.y) / 2, down: true }] : [];
  });
}


/** The height of a box's head: its name and what it says, cut to the lines `tiles.ts` cuts it to. */
function told(of: Tree, id: string, w: number): number {
  const said = of.entries.get(id)!.said.replace(/<[^>]+>/g, "").trim().length;
  return HEAD + Math.min(3, Math.ceil(said * LETTER / Math.max(w - 36, 20))) * LINE;
}
