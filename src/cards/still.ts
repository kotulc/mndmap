/** A slide of cards at one step as a still (`src/still.ts` draws the others): the scene its build
 *  opens, its tiles laid as on a wide stage, each its name and as much of what it says as fits. */
import type { Slide } from "../deck";
import { frame } from "../frame";
import type { Box } from "../layout";
import { lights } from "../lights";
import { set, text, wide, wrap } from "../lines";
import { escape } from "../markdown";
import { arrows } from "./arrange";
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
      + `width="${WIDTH + MARGIN * 2}" height="${HEIGHT + MARGIN * 2}" role="img" style="font-family:var(--mm-font, system-ui, sans-serif);text-rendering:geometricPrecision">`,
    `<title>${escape(slide.title)}</title>`,
    ...(top ? [`<text x="4" y="26" style="fill:${INK};font-size:22px;font-weight:700">${escape(open.title)}</text>`] : []),
    ...drawn.map(([id, b]) => card(of, of.entries.get(id)!, { ...b, y: b.y + top }, places, looks.get(id)?.className.includes("mm-marked") ?? false)),
    ...(of.visual === "steps" && open.id === of.root ? arrows(open.kids, places) : []).map((a) => `<path d="M-6 -7L4 0L-6 7" transform="translate(${a.x} ${a.y})`
      + `${a.down ? " rotate(90)" : ""}" style="fill:none;stroke:${INK};stroke-opacity:.6;stroke-width:2"/>`),
    "</svg>",
  ].join("\n");
}


/** A card: a box under its tiles, its edge at the top, what it says cut to its head; else a tile, its
 *  edge on the left, its name over what it holds and its text. */
function card(of: Tree, entry: Entry, { x, y, w, h }: Box, places: Map<string, Box>, mark: boolean): string {
  const box = entry.kids.some((k) => places.has(k));
  const stroke = mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${LINE};stroke-width:1`;
  const edge = box ? `x="${x}" y="${y}" width="${w}" height="2"` : `x="${x}" y="${y}" width="3" height="${h}"`;
  const hue = entry.colour ?? LINE;
  const room = { x: x + 14, w: Math.max(0, w - 26), end: y + h - 8 };

  // The name, on one line over tiles, else wrapped
  const names = wrap(escape(entry.title), room.w, box ? 1 : 3, 18, true);
  let at = y + 10;
  const drawn = names.map((n) => text(n, room.x, (at += 24) - 6, { size: 18, colour: INK, bold: true }));
  at += 4;

  // The names of the cards it holds, in rows
  if (!box && entry.kids.length) {
    let left = room.x;
    for (const kid of entry.kids) {
      const name = wrap(escape(of.entries.get(kid)!.title), room.w - 18, 1, 12)[0] ?? "";
      const across = wide(name, 12) + 18;
      if (left > room.x && left + across > room.x + room.w) [left, at] = [room.x, at + 25];
      if (at + 20 > room.end) break;
      drawn.push(`<rect x="${left}" y="${at}" width="${across}" height="20" rx="10" style="fill:none;stroke:${hue};stroke-opacity:.55"/>`
        + text(name, left + across / 2, at + 14, { size: 12, colour: INK }, "middle"));
      left += across + 5;
    }
    at += 28;
  }

  const said = { x: room.x, y: at, w: room.w, h: room.end - at };
  if (box) drawn.push(set(words(entry), said, { size: 14, colour: INK, faded: true }, 21, head(of, entry.id, w).lines));
  else drawn.push(set(entry.said, said, { size: 15, colour: INK, faded: true }, 21));
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" style="fill:${box ? "none" : FILL};${stroke}"/>`
    + `<rect ${edge} style="fill:${hue}"/>`
    // Its own window, so whatever font it is drawn in, no word leaves the card
    + `<svg x="${x}" y="${y}" width="${Math.max(0, w - 4)}" height="${h}" viewBox="${x} ${y} ${Math.max(0, w - 4)} ${h}">${drawn.join("")}</svg>`;
}
