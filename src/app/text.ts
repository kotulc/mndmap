/** Edits to a page's text, one slide at a time. Each changes the few lines it is about and leaves the
 *  rest as its author wrote it. A slide is counted from 0, the opening not among them. */
import { Lexer } from "marked";
import { split } from "../page";

type Span = { start: number; end: number };

const BLOCK = /^```mndmap[^\n]*\n([\s\S]*?)^```[ \t]*$/m;


/** Where each `##` section is in `text`. */
export function sections(text: string): Span[] {
  const { front, tokens } = split(text);
  const starts: number[] = [];
  let at = front.length;
  for (const t of tokens) {
    if (t.type === "heading" && t.depth === 2) starts.push(at);
    at += t.raw.length;
  }
  return starts.map((start, i) => ({ start, end: starts[i + 1] ?? text.length }));
}


/** A slide's own text. */
export function said(text: string, i: number): string {
  const s = sections(text)[i];
  return s ? text.slice(s.start, s.end).trimEnd() : "";
}


/** The page with a slide's text put in place of what it was. */
export function say(text: string, i: number, to: string): string {
  const s = sections(text)[i];
  return s ? `${text.slice(0, s.start)}${to.trimEnd()}\n${s.end < text.length ? "\n" : ""}${text.slice(s.end)}` : text;
}


/** The slide arranged by another visual: its `layout` line, or one added to its block. */
export function arranged(text: string, i: number, layout: string): string {
  const own = said(text, i);
  const block = BLOCK.exec(own);
  if (!block) return text;
  const inner = /^layout:.*$/m.test(block[1]!) ? block[1]!.replace(/^layout:.*$/m, `layout: ${layout}`) : `layout: ${layout}\n${block[1]}`;
  return say(text, i, own.replace(block[0], () => block[0].replace(block[1]!, () => inner)));
}


/** The names of a slide's cards in order: those its block lists (`filed`), else its headings. */
export function cards_of(text: string, i: number): { filed: boolean; names: string[] } {
  const own = said(text, i);
  const list = LIST.exec(BLOCK.exec(own)?.[1] ?? "");
  if (list) return { filed: true, names: entries(list) };
  return { filed: false, names: parts(own).cards.map((c) => /^#+\s*(.*)/.exec(c)![1]!.trim()) };
}


/** The slide with the card at `from` moved to `to`. */
export function moved(text: string, i: number, from: number, to: number): string {
  const own = said(text, i);
  const shift = <T,>(all: T[]) => { const out = [...all]; out.splice(to, 0, ...out.splice(from, 1)); return out; };
  const block = BLOCK.exec(own);
  const list = LIST.exec(block?.[1] ?? "");
  if (list) {
    const names = shift(entries(list));
    const line = list[1] !== undefined ? `cards: [${names.join(", ")}]\n` : `cards:\n${names.map((n) => `  - ${n}\n`).join("")}`;
    return say(text, i, own.replace(list[0], () => line));
  }
  const { head, cards } = parts(own);
  return say(text, i, [head, ...shift(cards)].join("\n\n"));
}


/** The page with a slide moved to another place in it. */
export function reordered(text: string, from: number, to: number): string {
  const all = sections(text);
  if (!all[from] || !all[to]) return text;
  const own = all.map((s) => text.slice(s.start, s.end).trimEnd());
  own.splice(to, 0, ...own.splice(from, 1));
  return `${text.slice(0, all[0]!.start)}${own.join("\n\n")}\n`;
}


/** The slide with a note under its heading: a comment, which no reader sees, for whoever works on the
 *  page next, a person or an agent. */
export function noted(text: string, i: number, note: string): string {
  const own = said(text, i);
  const end = own.indexOf("\n");
  const safe = note.trim().replace(/--+>?/g, "–");
  return say(text, i, `${own.slice(0, end < 0 ? own.length : end)}\n\n<!-- note: ${safe} -->${end < 0 ? "\n" : own.slice(end)}`);
}


/** The notes left on a slide. */
export function notes_of(text: string, i: number): string[] {
  return [...said(text, i).matchAll(/<!-- note: ([\s\S]*?) -->/g)].map((m) => m[1]!);
}


// `cards: [a, b]`, or a name to a line
const LIST = /^cards:[ \t]*(?:\[([^\]]*)\][ \t]*\n|\n((?:[ \t]*-[^\n]*\n)+))/m;

function entries(list: RegExpExecArray): string[] {
  const clean = (s: string) => s.trim().replace(/^(["'])(.*)\1$/, "$2");
  return (list[1] !== undefined ? list[1].split(",") : list[2]!.split("\n").map((l) => l.replace(/^\s*-/, ""))).map(clean).filter(Boolean);
}


/** A section cut into what comes before its cards and each card, a `###` heading and all under it. */
function parts(own: string): { head: string; cards: string[] } {
  const cards: string[] = [];
  let head = "";
  for (const t of new Lexer().lex(own)) {
    if (t.type === "heading" && t.depth === 3) cards.push(t.raw);
    else if (cards.length) cards[cards.length - 1] += t.raw;
    else head += t.raw;
  }
  return { head: head.trimEnd(), cards: cards.map((c) => c.trimEnd()) };
}
