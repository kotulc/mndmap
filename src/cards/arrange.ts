/** The visuals: ways to arrange one set of cards on a slide, by the slide's `layout`. Each gives every
 *  card its box and nothing else, so a card looks and opens the same in all of them, and a slide goes
 *  from one to another by one word (docs/configure/visuals.md). `cards`, each with what it holds, is `tiles.ts`. */
import type { Box } from "../layout";
import { rowed, type Rows } from "./matrix";
import type { Tree } from "./tree";

/** `grid`, cards of equal rank; `steps`, in order, an arrow between; `compare`, side by side, what
 *  they hold lined up in rows (`matrix.ts`); `layers`, one on another; `numbers`, a figure each; `profile`, one card
 *  between what goes in and what comes out; `board`, a column for each status, type or tag; `timeline`, along a
 *  line, each at its time; `cycle`, in a ring, the last leading to the first; `matrix`, in rows and columns, or in four parts by
 *  two questions. */
export const VISUALS = ["grid", "steps", "compare", "layers", "numbers", "profile", "board", "timeline", "cycle", "matrix"] as const;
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
  if (of.rows) return in_rows(of, w, h)?.boxes ?? grid(ids, w, h);
  if (visual === "layers") return layers(of, ids, w, h);
  if (visual === "steps") return steps(ids, w, h);
  if (visual === "profile") return profile(of, ids, w, h);
  if (visual === "board") return columns(of, ids, { x: 0, y: 0, w, h });
  if (visual === "timeline") return timeline(ids, w, h);
  if (visual === "cycle") return cycle(ids, w, h);
  if (visual === "matrix") return matrix(of, ids, w, h);
  return grid(ids, w, h, visual === "numbers" ? { shape: 1.3 } : {});
}


/** How a grid is laid: the shape its cards are nearest, the gap between them, the widest they are, whether they start at the top, and how tall one is for its width. */
type Grid = { shape?: number; gap?: number; wide?: number; high?: boolean; tall?: (cw: number) => number };

/** Rows of equal cards, in the count of columns that keeps them nearest `shape` and leaves the fewest
 *  places empty; no taller than their width needs, or as `tall` has it. */
export function grid(ids: string[], w: number, h: number, { shape = SHAPE, gap = GAP, wide = Infinity, high = false, tall = (cw) => cw / shape * 1.35 }: Grid = {}): Map<string, Box> {
  const n = ids.length;
  const size = (cols: number) => {
    const rows = Math.ceil(n / cols);
    const cw = Math.min(wide, (w - gap * (cols - 1)) / cols);
    return { cols, rows, cw, ch: Math.min((h - gap * (rows - 1)) / rows, tall(cw)) };
  };
  const cost = (s: ReturnType<typeof size>) => Math.abs(Math.log(s.cw / s.ch / shape))
    + (s.cols * s.rows - n) * .2 + (s.cw < NARROW && s.cols > 1 ? 5 : 0) + (1 - s.cw * s.ch * n / (w * h)) * 1.5;
  const { cols, rows, cw, ch } = Array.from({ length: n }, (_, i) => size(i + 1)).reduce((a, b) => cost(b) < cost(a) ? b : a);
  const [left, top] = [(w - cols * cw - gap * (cols - 1)) / 2, high ? 0 : (h - rows * ch - gap * (rows - 1)) / 2];
  return new Map(ids.map((id, i) => [id, { x: left + (i % cols) * (cw + gap), y: top + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }]));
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
  return grid(ids, w, h, { gap: ARROW });
}


// The room over a row of a timeline for its line and times, and beside a column of one
const TIMES = 62;
const BESIDE = 96;

/** One row under a line where each card has room, else one column beside it. */
function timeline(ids: string[], w: number, h: number): Map<string, Box> {
  const n = ids.length;
  const cw = (w - GAP * (n - 1)) / n;
  if (cw >= NARROW) {
    const ch = Math.min(h - TIMES, Math.max(cw * 1.1, 190));
    const top = (h - ch - TIMES) / 2 + TIMES;
    return new Map(ids.map((id, i) => [id, { x: i * (cw + GAP), y: top, w: cw, h: ch }]));
  }
  const ch = Math.min(150, (h - GAP * (n - 1)) / n);
  const top = (h - ch * n - GAP * (n - 1)) / 2;
  return new Map(ids.map((id, i) => [id, { x: BESIDE, y: top + i * (ch + GAP), w: w - BESIDE, h: ch }]));
}


/** A timeline's line, and a mark on it for each card with the place of its time. */
export function times(ids: string[], places: Map<string, Box>): { line: Box; marks: { x: number; y: number; at: Box }[] } {
  const all = ids.map((id) => places.get(id)!);
  const [first, last] = [all[0]!, all.at(-1)!];
  if (all.length < 2 || first.y === last.y) return { line: { x: first.x, y: first.y - 18, w: last.x + last.w - first.x, h: 0 },
    marks: all.map((b) => ({ x: b.x + 6, y: b.y - 18, at: { x: b.x, y: b.y - 54, w: b.w, h: 24 } })) };
  return { line: { x: first.x - 16, y: first.y, w: 0, h: last.y + last.h - first.y },
    marks: all.map((b) => ({ x: b.x - 16, y: b.y + 20, at: { x: 0, y: b.y + 8, w: BESIDE - 28, h: b.h - 8 } })) };
}


/** Two rows, the first read on and the second back, so the last stands under the first; two columns on an upright stage. */
function cycle(ids: string[], w: number, h: number): Map<string, Box> {
  const n = ids.length;
  if (n < 3) return steps(ids, w, h);
  const upright = h > w;
  const [long, short] = upright ? [h, w] : [w, h];
  const near = Math.ceil(n / 2);
  const deep = Math.min((short - ARROW) / 2, upright ? Infinity : 230);
  const top = (short - deep * 2 - ARROW) / 2;
  const across = (count: number) => (long - ARROW * (count - 1)) / count;
  if (upright ? deep < NARROW * .8 || across(near) < 60 : across(near) < NARROW) return grid(ids, w, h, { gap: ARROW });
  return new Map(ids.map((id, i) => {
    const back = i >= near;
    const count = back ? n - near : near;
    const size = across(count);
    const at = (back ? count - 1 - (i - near) : i) * (size + ARROW);
    const off = top + (back ? deep + ARROW : 0);
    return [id, upright ? { x: off, y: at, w: deep, h: size } : { x: at, y: off, w: size, h: deep }];
  }));
}


/** The room at the left and the foot of a matrix for what it asks. */
export const ASKED = 34;

/** Four parts, two by two, each holding its cards; past four, a grid. */
function matrix(of: Tree, ids: string[], w: number, h: number): Map<string, Box> {
  const [x, across, down] = [ASKED, w - ASKED, h - ASKED];
  const [cw, ch] = [(across - GAP) / 2, (down - GAP) / 2];
  const out = new Map<string, Box>();
  ids.slice(0, 4).forEach((id, i) => {
    const b = { x: x + (i % 2) * (cw + GAP), y: Math.floor(i / 2) * (ch + GAP), w: cw, h: ch };
    out.set(id, b);
    for (const [k, box] of within(of, id, b, 120).boxes) out.set(k, box);
  });
  return out;
}


/** The cards `id` holds, in its box `b`, in rows of equal cards at most `most` tall, and how `tall` the box is that holds them so.
 *  None where they would be too low to read: they are named in it. */
export function within(of: Tree, id: string, b: Box, most: number): { boxes: Map<string, Box>; tall: number } {
  const held = of.entries.get(id)!.kids;
  if (!held.length) return { boxes: new Map(), tall: 0 };
  // No more across than the rows need, so each is as wide as it can be
  const rows = Math.ceil(held.length / Math.max(1, Math.floor((b.w - PAD * 2 + GAP) / (NARROW * .8 + GAP))));
  const cols = Math.ceil(held.length / rows);
  const head = told(of, id, b.w);
  const round = head + PAD + GAP * (rows - 1);
  const [kw, kh] = [(b.w - PAD * 2 - GAP * (cols - 1)) / cols, Math.min(most, (b.h - round) / rows)];
  return { tall: round + most * rows, boxes: new Map(kh < 44 ? [] : held.map((k, j) => [k, { x: b.x + PAD + (j % cols) * (kw + GAP), y: b.y + head + Math.floor(j / cols) * (kh + GAP), w: kw, h: kh }])) };
}


/** A slide's columns and rows (`matrix.ts`), when it has them and there is room; else none. */
export function in_rows(of: Tree, w: number, h: number): Rows | undefined {
  return of.rows ? rowed(of, of.entries.get(of.root)!.kids, w, h, (id, cw) => told(of, id, cw)) : undefined;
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


// The most a card in a column is tall, and the head of one: its name alone
const ITEM = 150;
const NAMED = 38;

/** A column each, what it holds down it, all one size; across the stage in bands where a column would be
 *  too narrow to read. */
function columns(of: Tree, ids: string[], { x, y, w, h }: Box, widths = ids.map(() => 1), tallest = ITEM): Map<string, Box> {
  const held = ids.map((id) => of.entries.get(id)!.kids);
  const out = new Map<string, Box>();
  const all = widths.reduce((a, b) => a + b, 0);
  const room = w - GAP * (ids.length - 1);
  if (Math.min(...widths) / all * room >= NARROW) {
    const most = Math.max(1, ...held.map((k) => k.length));
    const kh = Math.min(tallest, (h - NAMED - PAD - GAP * (most - 1)) / most);
    let at = x;
    ids.forEach((id, i) => {
      const cw = widths[i]! / all * room;
      out.set(id, { x: at, y, w: cw, h });
      held[i]!.forEach((k, r) => out.set(k, { x: at + PAD, y: y + NAMED + r * (kh + GAP), w: cw - PAD * 2, h: kh }));
      at += cw + GAP;
    });
    return out;
  }
  // Bands, each as tall as the rows it needs
  const cols = Math.max(1, Math.floor((w - PAD * 2 + GAP) / (NARROW + GAP)));
  const rows = held.map((k) => Math.ceil(k.length / cols));
  const total = rows.reduce((a, b) => a + b, 0);
  const rh = Math.min(tallest, (h - ids.length * (NAMED + PAD) - GAP * (ids.length - 1) - GAP * (total - ids.length)) / Math.max(1, total));
  let top = y;
  ids.forEach((id, i) => {
    const bh = NAMED + PAD + rows[i]! * rh + GAP * Math.max(0, rows[i]! - 1);
    out.set(id, { x, y: top, w, h: bh });
    const kw = (w - PAD * 2 - GAP * (cols - 1)) / cols;
    held[i]!.forEach((k, j) => out.set(k, { x: x + PAD + (j % cols) * (kw + GAP), y: top + NAMED + Math.floor(j / cols) * (rh + GAP), w: kw, h: rh }));
    top += bh + GAP;
  });
  return out;
}


/** A card with what goes in on its left and what comes out on its right, an arrow's gap between, and the
 *  cards it works with in a band under all three; one under another on an upright stage. */
function profile(of: Tree, ids: string[], w: number, h: number): Map<string, Box> {
  const end = (id: string) => /\.(in|out|with)$/.exec(id)?.[1];
  const has = (which: string) => ids.find((id) => end(id) === which && of.entries.get(id)!.plain);
  const [into, out, near] = [has("in"), has("out"), has("with")];
  const own = ids.find((id) => !of.entries.get(id)!.plain)!;
  const boxes = new Map<string, Box>();
  const kids = (id?: string) => id ? of.entries.get(id)!.kids : [];
  const stack = (id: string | undefined, box: Box, across: number) => {
    if (!id) return;
    boxes.set(id, box);
    const held = kids(id);
    const rows = Math.ceil(held.length / across);
    const kh = Math.min(96, (box.h - NAMED - PAD - GAP * (rows - 1)) / rows);
    const kw = (box.w - PAD * 2 - GAP * (across - 1)) / across;
    held.forEach((k, i) => boxes.set(k, { x: box.x + PAD + (i % across) * (kw + GAP), y: box.y + NAMED + Math.floor(i / across) * (kh + GAP), w: kw, h: kh }));
  };
  const per = Math.max(1, Math.floor((w - PAD * 2 + GAP) / (NARROW + GAP)));

  if (w < NARROW * 3.4) {
    // Upright: what goes in, the card, what comes out, who with
    const need = (id: string | undefined, across: number) => id ? NAMED + PAD + Math.ceil(kids(id).length / across) * 58 : 0;
    const parts = [need(into, per), need(out, per), need(near, per)];
    const gaps = (into ? ARROW : 0) + (out ? ARROW : 0) + (near ? GAP : 0);
    const mid = Math.max(140, h - parts.reduce((a, b) => a + b, 0) - gaps);
    const shrink = Math.min(1, (h - gaps - mid) / Math.max(1, parts.reduce((a, b) => a + b, 0)));
    const [a, b, c] = parts.map((p) => p * shrink) as [number, number, number];
    let y = 0;
    if (into) { stack(into, { x: 0, y, w, h: a }, per); y += a + ARROW; }
    boxes.set(own, { x: 0, y, w, h: mid }); y += mid;
    if (out) { y += ARROW; stack(out, { x: 0, y, w, h: b }, per); y += b; }
    if (near) stack(near, { x: 0, y: y + GAP, w, h: c }, per);
    return boxes;
  }
  const across = Math.max(1, Math.min(kids(near).length, Math.floor((w - PAD * 2 + GAP) / (NARROW * 1.2 + GAP))));
  const band = near ? NAMED + PAD + Math.ceil(kids(near).length / across) * 84 + GAP * (Math.ceil(kids(near).length / across) - 1) : 0;
  const top = Math.min(h - (near ? band + GAP : 0), 460);
  const start = (h - top - (near ? band + GAP : 0)) / 2;
  const side = Math.min(300, w * .27);
  const left = into ? side + ARROW : 0;
  const right = out ? side + ARROW : 0;
  if (into) stack(into, { x: 0, y: start, w: side, h: top }, 1);
  if (out) stack(out, { x: w - side, y: start, w: side, h: top }, 1);
  const wide = Math.min(w - left - right, into && out ? Infinity : 760);
  boxes.set(own, { x: left + (!into && !out ? (w - wide) / 2 : !into ? w - right - wide - left : 0), y: start, w: wide, h: top });
  if (near) stack(near, { x: 0, y: start + top + GAP, w, h: band }, across);
  return boxes;
}


/** The order arrows are drawn between in a profile: what goes in, the card, what comes out. */
export function passed(of: Tree): string[] {
  const ids = of.entries.get(of.root)!.kids;
  return ids.filter((id) => !/\.with$/.test(id) || !of.entries.get(id)!.plain);
}


/** The arrows between steps: at the middle of each gap, pointing on (`turn`, in degrees from right); none where a
 *  row ends. In a `ring`, one from the last to the first too. */
export function arrows(ids: string[], places: Map<string, Box>, ring = false): { x: number; y: number; turn: number }[] {
  return (ring && ids.length > 2 ? [...ids, ids[0]!] : ids).slice(1).flatMap((id, i): { x: number; y: number; turn: number }[] => {
    const [a, b] = [places.get(ids[i]!)!, places.get(id)!];
    const beside = [Math.max(a.y, b.y), Math.min(a.y + a.h, b.y + b.h)];
    const over = [Math.max(a.x, b.x), Math.min(a.x + a.w, b.x + b.w)];
    if (beside[1]! > beside[0]!) return [{ x: a.x < b.x ? (a.x + a.w + b.x) / 2 : (b.x + b.w + a.x) / 2, y: (beside[0]! + beside[1]!) / 2, turn: a.x < b.x ? 0 : 180 }];
    return over[1]! > over[0]! && (ids.length < 3 || ring || Math.abs(a.x - b.x) < 1 && Math.abs(a.w - b.w) < 1)
      ? [{ x: (over[0]! + over[1]!) / 2, y: a.y < b.y ? (a.y + a.h + b.y) / 2 : (b.y + b.h + a.y) / 2, turn: a.y < b.y ? 90 : -90 }] : [];
  });
}


/** The height of a box's head: its name and what it says, cut to the lines `tiles.ts` cuts it to. */
function told(of: Tree, id: string, w: number): number {
  const said = of.entries.get(id)!.said.replace(/<[^>]+>/g, "").trim().length;
  return HEAD + Math.min(3, Math.ceil(said * LETTER / Math.max(w - 36, 20))) * LINE;
}
