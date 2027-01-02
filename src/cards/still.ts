/** A slide of cards at one step as a still (`src/still.ts` draws the others): the scene its build
 *  opens, its tiles laid as on a wide stage, each its name and as much of what it says as fits. */
import type { Slide } from "../deck";
import { frame } from "../frame";
import type { Box } from "../layout";
import { lights } from "../lights";
import { set, text, wide, wrap } from "../lines";
import { escape } from "../markdown";
import { drawn as marks, GRID, status_icon, WEIGHT } from "../glyphs";
import { arrows, ASKED, in_rows, passed, times } from "./arrange";
import { CHIP, TYPE, type Rows } from "./matrix";
import { head, tile } from "./tiles";
import { named, opened, tree, words, type Entry, type Tree } from "./tree";


// The stage a still is laid out for, a smaller one for a few cards, whose words then fill them, the room round it, and
// an open card's name over its tiles
const STAGE = [960, 600] as const;
const SMALL = [720, 450] as const;
const FEW = 4;
const MARGIN = 8;
const HEAD = 44;

// A card lower than this is its name on one line, smaller, with no icon
const LOW = 100;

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
  const lined = open.id === of.root ? in_rows(of, WIDTH, HEIGHT) : undefined;
  const drawn = [...places].filter(([id]) => !looks.get(id)?.className.includes("mm-hidden"));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${WIDTH + MARGIN * 2} ${HEIGHT + MARGIN * 2}" `
      + `width="${WIDTH + MARGIN * 2}" height="${HEIGHT + MARGIN * 2}" role="img" style="font-family:var(--mm-font, system-ui, sans-serif);text-rendering:geometricPrecision">`,
    `<title>${escape(slide.title)}</title>`,
    ...(top ? [`<text x="4" y="26" style="fill:${INK};font-size:22px;font-weight:700">${escape(open.title)}</text>`] : []),
    ...drawn.map(([id, b]) => card(of, of.entries.get(id)!, { ...b, y: b.y + top }, places, looks.get(id)?.className.includes("mm-marked") ?? false, lined)),
    ...(open.id === of.root && of.visual === "timeline" ? dated(of, open.kids, places) : []), ...(open.id === of.root && of.axes ? asked(of.axes, WIDTH, HEIGHT) : []),
    ...(open.id !== of.root ? [] : of.visual === "steps" || of.visual === "cycle" ? arrows(open.kids, places, of.visual === "cycle") : of.visual === "profile" ? arrows(passed(of), places) : []).map((a) => `<path d="M-6 -7L4 0L-6 7" transform="translate(${a.x} ${a.y})`
      + `${a.turn ? ` rotate(${a.turn})` : ""}" style="fill:none;stroke:${INK};stroke-opacity:.6;stroke-width:2"/>`),
    "</svg>",
  ].join("\n");
}


/** A timeline's line, its marks and times. */
function dated(of: Tree, ids: string[], places: Map<string, Box>): string[] {
  const { line, marks } = times(ids, places);
  return [`<path d="M${line.x} ${line.y}h${line.w}v${line.h}" style="fill:none;stroke:${INK};stroke-opacity:.35;stroke-width:2"/>`, ...marks.flatMap(({ x, y, at }, i) => {
    const { when, colour } = of.entries.get(ids[i]!)!;
    return [`<rect x="${x - 5}" y="${y - 5}" width="10" height="10" style="fill:${colour ?? INK}"/>`, ...(when ? wrap(escape(when), at.w, 2, 15, true).map((l, n) => text(l, at.x, at.y + 17 + n * 19, { size: 15, colour: INK, bold: true })) : [])];
  })];
}


/** What a matrix asks, along its foot and up its left. */
function asked({ across, up }: NonNullable<Tree["axes"]>, w: number, h: number): string[] {
  const said = (s: string, x: number, y: number, anchor?: "end") => text(escape(s), x, y, { size: 15, colour: INK, faded: true }, ...(anchor ? [anchor] as const : []));
  return [said(across[0], ASKED, h - 8), said(across[1], w, h - 8, "end"), `<g transform="translate(18 0) rotate(-90)">${said(up[0], ASKED - h, 0)}${said(up[1], 0, 0, "end")}</g>`];
}


/** A card: a box under its tiles, its edge at the top, what it says cut to its head; else a tile, its
 *  edge on the left, its name over what it holds and its text. */
function card(of: Tree, entry: Entry, { x, y, w, h }: Box, places: Map<string, Box>, mark: boolean, lined?: Rows): string {
  if (lined?.lines.has(entry.id)) return chip(entry, { x, y, w, h }, lined, mark);
  // An answer, a column's own: its name over its chips, or its words, at the scale of the whole
  const answer = !!lined && entry.parent !== of.root;
  const box = !answer && entry.kids.some((k) => places.has(k));
  const stroke = mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${LINE};stroke-width:1`;
  const edge = box ? `x="${x}" y="${y}" width="${w}" height="2"` : `x="${x}" y="${y}" width="3" height="${h}"`;
  const hue = entry.colour ?? LINE;
  const room = { x: x + 14, w: Math.max(0, w - 26), end: y + h - 8 };

  // The name, on one line over tiles, else wrapped; under it its status and kind; its icon at the right, beside both
  const small = !box && !answer && h < LOW;
  const size = entry.plain ? 14 : answer ? TYPE.name * lined.scale : small ? 14 : 18;
  const kind = escape(entry.kind ?? "");
  const worn = !!(kind || entry.status);
  const px = !entry.icon || small ? 0 : worn && !box ? 36 : 20;
  const beside = box && worn ? (entry.status ? 18 : 0) + wide(kind, 12) + 12 : 0;
  const names = wrap(escape(entry.title), room.w - (px && px + 10) - beside, box || small ? 1 : 3, size, true);
  const shot = entry.picture && !box && h > 150 ? Math.round((h - 44) * (entry.said || entry.tags || entry.kids.length ? .6 : .92)) : 0;
  let at = y + shot + (entry.plain ? 4 : 10);
  const drawn = names.map((n) => text(n, room.x, (at += 24) - 6, { size, colour: INK, bold: true, ...(entry.plain && { faded: true }) }));
  const glyph = (path: string, gx: number, gy: number, px: number, colour: string) => `<g transform="translate(${gx} ${gy}) scale(${px / GRID})" style="fill:none;color:${INK};stroke:${colour};stroke-width:${WEIGHT * (px > 30 ? 1 : 1.2)};stroke-linecap:round;stroke-linejoin:round">${marks(path)}</g>`;
  if (shot) drawn.unshift(`<image href="${escape(entry.picture!.src)}" x="${x + 3}" y="${y + 1}" width="${w - 4}" height="${shot}" preserveAspectRatio="xMidYMid slice"/>`);
  if (entry.icon) drawn.push(glyph(entry.icon, room.x + room.w - px, y + shot + 12, px, hue));
  if (worn) {
    const from = box ? room.x + room.w - (px && px + 10) - beside + 12 : room.x;
    const line = box ? at - 6 : (at += 18) - 4;
    if (entry.status) drawn.push(glyph(status_icon(entry.status), from, line - 12, 14, INK));
    if (kind) drawn.push(text(kind, from + (entry.status ? 18 : 0), line, { size: 12, colour: INK, faded: true }));
  }
  at += 4;

  // The names of the cards it holds, in rows
  const chips = [...named(of, entry).map((k) => ({ name: k.title, fill: hue, much: .2 })),
    ...(entry.tags ?? []).map((t) => ({ name: t.name, fill: t.colour ?? INK, much: t.colour ? .24 : .1 }))];
  if (!box && chips.length && !(answer && places.has(entry.kids[0]!))) {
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
  else if (answer) drawn.push(set(entry.said, { ...said, y: at - 2 }, { size: TYPE.said * lined.scale, colour: INK, faded: true }, TYPE.line * lined.scale));
  else drawn.push(set(entry.said, said, { size: 15, colour: INK, faded: true }, 21));
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" style="fill:${box ? "none" : FILL};${stroke}"/>`
    + (entry.plain ? "" : `<rect ${edge} style="fill:${hue}"/>`)
    // Its own window, so whatever font it is drawn in, no word leaves the card
    + `<svg x="${x}" y="${y}" width="${Math.max(0, w - 4)}" height="${h}" viewBox="${x} ${y} ${Math.max(0, w - 4)} ${h}">${drawn.join("")}</svg>`;
}


/** A chip in an answer: a small card, its name at most on two lines, its icon at the right, and what there is room to say. */
function chip(entry: Entry, { x, y, w, h }: Box, { scale, lines }: Rows, mark: boolean): string {
  const [size, row, told] = [TYPE.chip * scale, TYPE.row * scale, TYPE.told * scale];
  const px = entry.icon ? 16 * scale : 0;
  const names = wrap(escape(entry.title), w - 20 - (px && px + 4), Math.max(1, Math.floor((h - CHIP) / row)), size, true).slice(0, 2);
  const says = lines.get(entry.id) ? wrap(escape(words(entry)), w - 20, lines.get(entry.id)!, told) : [];
  let at = y + (h - names.length * row - says.length * told * 1.4) / 2;
  const hue = entry.colour ?? LINE;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" style="fill:${hue};fill-opacity:.1;${mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${LINE};stroke-width:1`}"/><rect x="${x}" y="${y}" width="3" height="${h}" style="fill:${hue}"/>`
    + (entry.icon ? `<g transform="translate(${x + w - 8 - px} ${at + (row - px) / 2}) scale(${px / GRID})" style="fill:none;color:${INK};stroke:${hue};stroke-width:${WEIGHT * 1.2};stroke-linecap:round;stroke-linejoin:round">${marks(entry.icon)}</g>` : "")
    + names.map((l) => text(l, x + 11, (at += row) - row * .28, { size, colour: INK, bold: true })).join("")
    + says.map((l) => text(l, x + 11, (at += told * 1.4) - told * .4, { size: told, colour: INK, faded: true })).join("");
}
