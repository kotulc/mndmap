/** A slide of cards at one step as a still (`src/still.ts` draws the others): the scene its build
 *  opens, its tiles laid as on a wide stage, each its name and as much of what it says as fits. */
import type { Slide } from "../deck";
import { frame } from "../frame";
import type { Box } from "../layout";
import { lights } from "../lights";
import { escape, xhtml } from "../markdown";
import { head, tile } from "./tiles";
import { opened, tree, words, type Entry, type Tree } from "./tree";


// The stage a still is laid out for, the room round it, and an open card's name over its tiles
const WIDTH = 960;
const HEIGHT = 600;
const MARGIN = 8;
const HEAD = 44;

const INK = "var(--mm-ink, var(--site-gray-900, currentColor))";
const LINE = "var(--mm-line, color-mix(in oklab, currentColor 25%, transparent))";
const FILL = "var(--mm-fill, color-mix(in oklab, currentColor 4%, transparent))";
const ACCENT = "var(--mm-accent, var(--site-primary-600, #2563eb))";


/** `slide` at `step` as SVG text. */
export function cards(slide: Slide, step: number): string {
  const of = tree(slide);
  const open = of.entries.get(opened(of, slide, step))!;
  const looks = lights(frame(slide, step), slide.nodes);
  const top = open.id === of.root ? 0 : HEAD;
  const places = open.kids.length ? tile(of, open.id, WIDTH, HEIGHT - top) : new Map([[open.id, { x: 0, y: 0, w: WIDTH, h: HEIGHT - top }]]);
  const drawn = [...places].filter(([id]) => !looks.get(id)?.className.includes("mm-hidden"));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${WIDTH + MARGIN * 2} ${HEIGHT + MARGIN * 2}" `
      + `width="${WIDTH + MARGIN * 2}" height="${HEIGHT + MARGIN * 2}" role="img" style="font-family:var(--mm-font, system-ui, sans-serif)">`,
    `<title>${escape(slide.title)}</title>`,
    ...(top ? [`<text x="4" y="26" style="fill:${INK};font-size:22px;font-weight:700">${escape(open.title)}</text>`] : []),
    ...drawn.map(([id, b]) => card(of, of.entries.get(id)!, { ...b, y: b.y + top }, places, looks.get(id)?.className.includes("mm-marked") ?? false)),
    "</svg>",
  ].join("\n");
}


/** A card: a box under its tiles, its edge at the top, what it says cut to its head; else a tile, its
 *  edge on the left, its name over its text and what it holds. */
function card(of: Tree, entry: Entry, { x, y, w, h }: Box, places: Map<string, Box>, mark: boolean): string {
  const box = entry.kids.some((k) => places.has(k));
  const stroke = mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${LINE};stroke-width:1`;
  const edge = box ? `x="${x}" y="${y}" width="${w}" height="2"` : `x="${x}" y="${y}" width="3" height="${h}"`;
  const hue = entry.colour ?? LINE;
  const chips = box ? "" : entry.kids.map((k) => `<span style="display:inline-block;margin:0 5px 4px 0;padding:1px 8px;`
    + `border:1px solid color-mix(in oklch, ${hue} 55%, transparent);border-radius:999px;font-size:12px;line-height:18px">${escape(of.entries.get(k)!.title)}</span>`).join("");
  const lines = box ? head(of, entry.id, w).lines : 0;
  const cut = `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines};overflow:hidden;font-size:14px;`;
  const said = entry.said && `<div style="${box ? cut : ""}opacity:.75">${box ? words(entry) : xhtml(entry.said)}</div>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" style="fill:${box ? "none" : FILL};${stroke}"/>`
    + `<rect ${edge} style="fill:${hue}"/>`
    + `<foreignObject x="${x + 14}" y="${y + 10}" width="${Math.max(0, w - 26)}" height="${Math.max(0, h - 18)}">`
    + `<div xmlns="http://www.w3.org/1999/xhtml" style="color:${INK};font-size:15px;line-height:21px;height:100%;overflow:hidden">`
    + `<div style="margin:0 0 4px;font-size:18px;font-weight:700;line-height:24px">${escape(entry.title)}</div>`
    + `${chips && `<div>${chips}</div>`}${said}</div></foreignObject>`;
}
