/** Text set in a still as SVG text, wrapped here by the width of its letters, about. HTML in a
 *  `<foreignObject>` would wrap itself, but Safari draws any of it that is faded or clipped at its own
 *  size, whatever the SVG is scaled to. */
import type { Box } from "./layout";


// Letters' widths, in ems of a plain sans drawn small, when Safari spaces it wider: narrow, wide, capitals and figures, the rest
const WIDTHS: [RegExp, number][] = [[/[iljtfrI.,:;'’|!()[\]\s]/, .36], [/[mwMW—…%@]/, .95], [/[A-Z0-9]/, .73]];
const LETTER = .61;
const BOLD = 1.06;

// How much larger a card's figure is than the text under it, and the gap after a paragraph, in lines
const FIGURE = 2.2;
const APART = .3;

export type Ink = { size: number; colour: string; bold?: boolean; faded?: boolean };


/** How wide `text` (escaped) is, about, at `size`. */
export function wide(text: string, size: number, bold = false): number {
  const em = letters(text).reduce((n, c) => n + (c.length > 2 ? LETTER : WIDTHS.find(([of]) => of.test(c))?.[1] ?? LETTER), 0);
  return em * size * (bold ? BOLD : 1);
}


/** `text` (escaped) broken into at most `most` lines `w` wide, the last ending in … when cut. */
export function wrap(text: string, w: number, most: number, size: number, bold = false): string[] {
  const fits = (s: string) => wide(s, size, bold) <= w;
  const cut = (s: string) => {
    const kept = letters(s);
    while (kept.length && !fits(`${kept.join("")}…`)) kept.pop();
    return `${kept.join("").trimEnd()}…`;
  };
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const kept = lines.slice(0, Math.max(0, most)).map((l) => fits(l) ? l : cut(l));
  if (kept.length && lines.length > kept.length && !kept[kept.length - 1]!.endsWith("…")) kept[kept.length - 1] = cut(`${kept[kept.length - 1]} `);
  return kept;
}


/** One line of `text` (escaped), its baseline at `y`. */
export function text(said: string, x: number, y: number, { size, colour, bold, faded }: Ink, anchor = "start"): string {
  return `<text x="${round(x)}" y="${round(y)}" text-anchor="${anchor}" style="fill:${colour};font-size:${size}px`
    + `${bold ? ";font-weight:700" : ""}${faded ? ";fill-opacity:.75" : ""}">${said}</text>`;
}


/** HTML from `markdown` set in a box, a line every `step`, as far as it fits (or for `most` lines):
 *  its paragraphs, items and rows as plain lines, a card's figure large. */
export function set(html: string, { x, y, w, h }: Box, ink: Ink, step: number, most = Infinity): string {
  const out: string[] = [];
  let at = y;
  for (const { said, figure } of blocks(html)) {
    const size = figure ? ink.size * FIGURE : ink.size;
    const high = figure ? step * FIGURE * .85 : step;
    const lines = wrap(said, w, Math.min(most - out.length, Math.floor((y + h - at) / high)), size, figure);
    if (!lines.length) break;
    for (const l of lines) {
      out.push(text(l, x, at + high * .72, figure ? { ...ink, size, bold: true, faded: false } : ink));
      at += high;
    }
    at += step * APART;
  }
  return out.join("");
}


/** HTML's blocks as escaped text, items with their bullets. */
function blocks(html: string): { said: string; figure: boolean }[] {
  // A line broken in the source is a space, but in code
  return html.replace(/<pre[\s\S]*?<\/pre>/g, (code) => code.replace(/\n/g, "<br>")).replace(/\s*\n\s*/g, " ").replace(/<p class="mm-figure">/g, "\n\u0001").replace(/<li[^>]*>\s*(<p>)?/g, "\n• ").replace(/<\/t[dh]>/g, " ")
    .replace(/<\/?(p|ul|ol|h\d|pre|tr|table|blockquote|hr|br|div)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, "")
    .split("\n").map((s) => s.trim()).filter((s) => s && s !== "•")
    .map((s) => ({ said: s.replace("\u0001", ""), figure: s.startsWith("\u0001") }));
}


/** Escaped text's letters, each entity one. */
function letters(said: string): string[] {
  return said.match(/&[#\w]+;|./gsu) ?? [];
}


function round(n: number): number {
  return Math.round(n * 10) / 10;
}
