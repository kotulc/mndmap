/** A slide of cards at one step as a still (`src/still.ts` draws the others): the scene its build
 *  opens, its tiles laid as on a wide stage, each its name and as much of what it says as fits. */
import type { Slide } from "../deck";
import { frame } from "../frame";
import type { Box } from "../layout";
import { lights } from "../lights";
import { set, text, wide, wrap } from "../lines";
import { escape } from "../markdown";
import { drawn as marks, GRID, status_icon, WEIGHT } from "../glyphs";
import { arrows, passed } from "./arrange";
import { head, tile } from "./tiles";
import { opened, tree, words, type Entry, type Tree } from "./tree";


// The stage a still is laid out for, a smaller one for a few cards, whose words then fill them, the room round it, and
// an open card's name over its tiles
const STAGE = [960, 600] as const;
const SMALL = [720, 450] as const;
const FEW = 4;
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
  const [WIDTH, HEIGHT] = of.visual === "grid" && open.id === of.root && open.kids.length <= FEW ? SMALL : STAGE;
  const top = open.id === of.root ? 0 : HEAD;
  const places = open.kids.length ? tile(of, open.id, WIDTH, HEIGHT - top) : new Map([[open.id, { x: 0, y: 0, w: WIDTH, h: HEIGHT - top }]]);
  const drawn = [...places].filter(([id]) => !looks.get(id)?.className.includes("mm-hidden"));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${WIDTH + MARGIN * 2} ${HEIGHT + MARGIN * 2}" `
      + `width="${WIDTH + MARGIN * 2}" height="${HEIGHT + MARGIN * 2}" role="img" style="font-family:var(--mm-font, system-ui, sans-serif);text-rendering:geometricPrecision">`,
    `<title>${escape(slide.title)}</title>`,
    ...(top ? [`<text x="4" y="26" style="fill:${INK};font-size:22px;font-weight:700">${escape(open.title)}</text>`] : []),
    ...drawn.map(([id, b]) => card(of, of.entries.get(id)!, { ...b, y: b.y + top }, places, looks.get(id)?.className.includes("mm-marked") ?? false)),
    ...(open.id === of.root && of.visual === "steps" ? arrows(open.kids, places) : open.id === of.root && of.visual === "profile" ? arrows(passed(of), places) : []).map((a) => `<path d="M-6 -7L4 0L-6 7" transform="translate(${a.x} ${a.y})`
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

  // The name, on one line over tiles, else wrapped; under it its status and kind; its icon at the right, beside both
  const size = entry.plain ? 14 : 18;
  const kind = escape(entry.kind ?? "");
  const worn = !!(kind || entry.status);
  const px = !entry.icon ? 0 : worn && !box ? 36 : 20;
  const beside = box && worn ? (entry.status ? 18 : 0) + wide(kind, 12) + 12 : 0;
  const names = wrap(escape(entry.title), room.w - (px && px + 10) - beside, box ? 1 : 3, size, true);
  let at = y + (entry.plain ? 4 : 10);
  const drawn = names.map((n) => text(n, room.x, (at += 24) - 6, { size, colour: INK, bold: true, ...(entry.plain && { faded: true }) }));
  const glyph = (path: string, gx: number, gy: number, px: number, colour: string) => `<g transform="translate(${gx} ${gy}) scale(${px / GRID})" style="fill:none;color:${INK};stroke:${colour};stroke-width:${WEIGHT * (px > 30 ? 1 : 1.2)};stroke-linecap:round;stroke-linejoin:round">${marks(path)}</g>`;
  if (entry.icon) drawn.push(glyph(entry.icon, room.x + room.w - px, y + 12, px, hue));
  if (worn) {
    const from = box ? room.x + room.w - (px && px + 10) - beside + 12 : room.x;
    const line = box ? at - 6 : (at += 18) - 4;
    if (entry.status) drawn.push(glyph(status_icon(entry.status), from, line - 12, 14, INK));
    if (kind) drawn.push(text(kind, from + (entry.status ? 18 : 0), line, { size: 12, colour: INK, faded: true }));
  }
  at += 4;

  // The names of the cards it holds, in rows
  const chips = [...entry.kids.filter((k) => !of.entries.get(k)!.facet).map((k) => ({ name: of.entries.get(k)!.title, fill: hue, much: .2 })),
    ...(entry.tags ?? []).map((t) => ({ name: t.name, fill: t.colour ?? INK, much: t.colour ? .24 : .1 }))];
  if (!box && chips.length) {
    let left = room.x;
    for (const chip of chips) {
      const name = wrap(escape(chip.name), room.w - 18, 1, 12)[0] ?? "";
      const across = wide(name, 12) + 18;
      if (left > room.x && left + across > room.x + room.w) [left, at] = [room.x, at + 25];
      if (at + 20 > room.end) break;
      drawn.push(`<rect x="${left}" y="${at}" width="${across}" height="20" style="fill:${chip.fill};fill-opacity:${chip.much}"/>`
        + text(name, left + across / 2, at + 14, { size: 12, colour: INK }, "middle"));
      left += across + 5;
    }
    at += 28;
  }

  const said = { x: room.x, y: at, w: room.w, h: room.end - at };
  if (box) drawn.push(set(words(entry), said, { size: 14, colour: INK, faded: true }, 21, head(of, entry.id, w).lines));
  else drawn.push(set(entry.said, said, { size: 15, colour: INK, faded: true }, 21));
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" style="fill:${box ? "none" : FILL};${stroke}"/>`
    + (entry.plain ? "" : `<rect ${edge} style="fill:${hue}"/>`)
    // Its own window, so whatever font it is drawn in, no word leaves the card
    + `<svg x="${x}" y="${y}" width="${Math.max(0, w - 4)}" height="${h}" viewBox="${x} ${y} ${Math.max(0, w - 4)} ${h}">${drawn.join("")}</svg>`;
}
