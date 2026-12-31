/** Cards in rows: the same thing asked of each column, answer beside answer. `compare` lines up what its cards hold; a
 *  `matrix` names its `rows`, and a system's may have a status, a type, a tag or a holder on either side. Every column is as
 *  wide as the next, a row as high as its fullest cell, and what an answer lists stands in it as chips. */
import type { Node } from "../deck";
import type { Box } from "../layout";
import { wide } from "../lines";
import { slug } from "../markdown";
import { words, type Tree } from "./tree";


// An answer that is a list, each item short enough to be a name, and the marks a name goes without
const LIST = /^(?:[-*+][ \t]+\S.*(?:\n|$))+$/;
const NAME = 60;
const MARKS = /\[([^\]]*)\]\([^)]*\)|[*`]/g;


/** `nodes` with every column's answers in the same rows: those named, else those the columns share, a blank where one has
 *  none; and lists as chips. Columns that share too few keep their own, each row whatever comes next. */
export function lined(nodes: Node[], rows?: string[]): Node[] {
  const under = (id: string): Node[] => nodes.filter((n) => n.parent === id);
  const deep = (n: Node): Node[] => [n, ...under(n.id).flatMap(deep)];
  const tops = nodes.filter((n) => !n.parent);
  const labels = new Map(tops.flatMap((t) => under(t.id)).map((n) => [slug(n.label), n.label]));
  const most = Math.max(0, ...tops.map((t) => under(t.id).length));
  const shared = rows ? rows.map((r) => [slug(r), labels.get(slug(r)) ?? r] as const) : labels.size <= most + 1 ? [...labels] : undefined;
  return tops.flatMap((t) => {
    const own = under(t.id);
    const cells = shared ? shared.map(([key, label]) => own.find((n) => slug(n.label) === key) ?? blank(t, key, label)) : own;
    return [t, ...cells.flatMap((c) => c.body && !under(c.id).length ? chipped(c) : deep(c))];
  });
}


const blank = (t: Node, key: string, label: string): Node => ({ id: `${t.id}.${key}`, label, body: "", role: "block", kind: "", parent: t.id, facet: true });


/** An answer that only lists names, as a chip for each. */
function chipped(cell: Node): Node[] {
  const items = LIST.test(`${cell.body.trim()}\n`) ? cell.body.trim().split("\n").map((l) => l.replace(/^[-*+]\s+/, "").replace(MARKS, "$1").trim()) : [];
  if (!items.length || items.some((x) => x.length > NAME)) return [cell];
  return [{ ...cell, body: "" }, ...[...new Set(items)].map((label, i): Node => ({ id: `${cell.id}.${i + 1}`, label, body: "", role: "block", kind: "", parent: cell.id, facet: true }))];
}


// The gap between columns and rows, the room inside a column, inside an answer round its chips, and between those
const GAP = 12;
const PAD = 10;
const IN = 10;
const APART = 6;
// The least a column is wide, and an answer high
const NARROW = 132;
const LOW = 40;
// What is tried, best first: how large it is all written, and what a chip is: a card that says what it does, its name
// alone, or, on a low stage, a word in a line of them, beside answers cut to two lines
type As = "told" | "named" | "word";
const TRIES: [number, As][] = [[1.3, "told"], [1.15, "told"], [1, "told"], [1.3, "named"], [1.15, "named"], [1, "named"], [.9, "named"], [.8, "named"], [1, "word"], [.9, "word"], [.8, "word"]];
// The most a row is higher than it needs, to fill a stage
const ROOMY = 1.3;

/** Sizes at a scale of 1: an answer's name, its words, a chip's name and what it says, and the lines of each. */
export const TYPE = { name: 15, said: 13, chip: 13, told: 12, line: 20, row: 17 };
/** An answer's name with the room round it, and a chip's own. */
export const headed = (scale: number) => 14 + TYPE.name * 1.25 * scale;
export const CHIP = 10;

/** `scale`: how large its words are; `lines`: how many of what it says a chip shows. */
export type Rows = { boxes: Map<string, Box>; scale: number; lines: Map<string, number> };


/** The boxes of columns `ids`, their answers, and the chips in those, in `w` by `h` under heads `head` high; none where a
 *  column would be too narrow, or a row too low, to read. */
export function rowed(of: Tree, ids: string[], w: number, h: number, head: (id: string, w: number) => number): Rows | undefined {
  const kids = (id: string) => of.entries.get(id)!.kids;
  const cw = (w - GAP * (ids.length - 1)) / ids.length;
  const count = Math.max(0, ...ids.map((id) => kids(id).length));
  if (cw < NARROW || !count) return undefined;
  const inner = cw - PAD * 2;
  const top = Math.max(...ids.map((id) => head(id, cw)));
  const free = h - top - PAD - GAP * (count - 1);

  /** The chips of an answer: how many stand side by side, how large each is, and the lines each says. */
  const chips = (held: string[], s: number, as: As) => {
    const all = held.map((id) => of.entries.get(id)!);
    const room = inner - IN * 2;
    const widest = Math.max(...all.map((e) => wide(e.title, TYPE.chip * s, true) + (e.icon ? 26 * s : 0) + 28));
    const cols = Math.max(1, Math.min(all.length, Math.floor((room + APART) / (widest + APART))));
    const across = (room - APART * (cols - 1)) / cols;
    const lines = as === "told" ? Math.max(...all.map((e) => e.facet ? 0 : Math.min(2, Math.ceil(wide(words(e), TYPE.told * s) / (across - 24))))) : 0;
    const high = CHIP + (widest > across && all.some((e) => /\s/.test(e.title)) ? 2 : 1) * TYPE.row * s + lines * TYPE.told * 1.4 * s;
    // A word too long for it would be cut
    const cut = all.some((e) => Math.max(...e.title.split(/\s+/).map((x) => wide(x, TYPE.chip * s, true))) + (e.icon ? 26 * s : 0) + 22 > across);
    return { cols, across, high, lines, cut, all: Math.ceil(all.length / cols) * (high + APART) - APART };
  };
  /** The lines words take, set one after another. */
  const flow = (held: string[], s: number) => {
    let [rows, at] = [1, 0];
    for (const id of held) {
      const x = wide(of.entries.get(id)!.title, TYPE.told * s) + 22;
      if (at && at + x > inner - 28) [rows, at] = [rows + 1, 0];
      at += x;
    }
    return rows;
  };
  const need = (id: string | undefined, s: number, as: As) => {
    if (!id) return 0;
    const e = of.entries.get(id)!;
    if (e.kids.length) return headed(s) + (as === "word" ? flow(e.kids, s) * 24 + 14 : chips(e.kids, s, as).all + IN);
    const items = (e.said.match(/<li/g) ?? []).length;
    const all = Math.max(items, Math.ceil(wide(words(e), TYPE.said * s) * 1.1 / (inner - 32)));
    return headed(s) + (e.said ? (as === "word" ? Math.min(2, all) : all) * TYPE.line * s + 10 : 0);
  };
  const sized = ([s, as]: [number, As]) => ({ s, as, rows: Array.from({ length: count }, (_, r) => Math.max(LOW, ...ids.map((id) => need(kids(id)[r], s, as)))) });
  const sum = (rows: number[]) => rows.reduce((a, b) => a + b, 0);
  const holding = ids.flatMap(kids).map((id) => kids(id)).filter((held) => held.length);
  const tried = TRIES.filter(([s, as]) => as === "word" || !holding.some((held) => chips(held, s, as).cut)).map(sized);
  const { s, as, rows } = tried.find((t) => sum(t.rows) <= free) ?? tried.at(-1)!;
  const stretch = Math.min(ROOMY, free / sum(rows));
  if (Math.min(...rows) * stretch < LOW * .8) return undefined;

  const heights = rows.map((r) => r * stretch);
  const high = top + sum(heights) + GAP * (count - 1) + PAD;
  const out: Rows = { boxes: new Map(), scale: s, lines: new Map() };
  ids.forEach((id, i) => {
    const x = i * (cw + GAP);
    let y = (h - high) / 2;
    out.boxes.set(id, { x, y, w: cw, h: high });
    y += top;
    kids(id).forEach((cell, r) => {
      const tall = heights[r]!;
      out.boxes.set(cell, { x: x + PAD, y, w: inner, h: tall });
      const held = kids(cell);
      // Words are named in the answer
      const c = held.length && as !== "word" ? chips(held, s, as) : undefined;
      if (c) held.forEach((k, j) => {
        out.lines.set(k, c.lines);
        out.boxes.set(k, { x: x + PAD + IN + (j % c.cols) * (c.across + APART), y: y + headed(s) + Math.floor(j / c.cols) * (c.high + APART), w: c.across, h: c.high });
      });
      y += tall + GAP;
    });
  });
  return out;
}
