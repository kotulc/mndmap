/** A frame drawn as a still: one SVG of a slide at one step, without React or React Flow, for pages,
 *  previews and the CLI. Colours come from the player's tokens when the page sets them, else from an
 *  mndsite page's, else from the text colour, so an inlined still follows the page's theme. */
import { carded, type Node, type Sketch, type Slide } from "./deck";
import { image } from "./figure";
import { frame } from "./frame";
import { dashes, drawn, GRID, head, icon, ink, marker, shape, status_icon, tint, WEIGHT } from "./glyphs";
import { depthwise, HEIGHT, HELD, path, place, SMALL, within, type Box } from "./layout";
import { cards } from "./cards/still";
import { set } from "./lines";
import { escape, markdown } from "./markdown";
import { draw } from "./plot/draw";
import { looks, marks } from "./plot/looks";


// Room round the drawing, and the colours a still draws with
const MARGIN = 24;
const INK = "var(--mm-ink, var(--site-gray-900, currentColor))";
const LINE = "var(--mm-edge, currentColor)";
const ACCENT = "var(--mm-accent, var(--site-primary-600, #2563eb))";
// A node is raised off the ground: filled and outlined a shade stronger than the lines
const FILL = "var(--mm-node, color-mix(in oklab, currentColor 8%, transparent))";
const STROKE = "var(--mm-stroke, color-mix(in oklab, currentColor 55%, transparent))";


/** `slide` at `step` as SVG text, its ids prefixed with `name`; framed on the whole slide, so its
 *  stills line up when flipped through. `drawing` is the deck's, for a slide that uses it. */
export function still(slide: Slide, step: number, name: string, drawing?: Sketch): string {
  if (carded(slide.layout)) return cards(slide, step);
  if (slide.plot) return plotted(slide, step);
  const { boxes, routes } = place(slide, drawing && place(drawing));
  const { shown, marked } = frame(slide, step);
  const gaps = `${name}-gaps`;

  // Framed on every node and route, so a bending line is never cut
  const points = [...boxes.values()].flatMap((b) => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }])
    .concat([...routes.values()].flatMap((r) => r.points));
  const x = Math.min(...points.map((p) => p.x)) - MARGIN;
  const y = Math.min(...points.map((p) => p.y)) - MARGIN;
  const w = Math.max(...points.map((p) => p.x)) + MARGIN - x;
  const h = Math.max(...points.map((p) => p.y)) + MARGIN - y;

  // Edges under nodes, each label in a gap cut from the lines; hidden items are left out
  const labelled = slide.edges.filter((e) => shown.has(e.id) && e.label).map((e) => ({ ...routes.get(e.id)!.label, text: e.label }));
  const half = (text: string) => text.length * SMALL / 2 + 6;
  const cuts = labelled.map((l) => `<rect x="${l.x - half(l.text)}" y="${l.y - 11}" width="${half(l.text) * 2}" height="22" fill="black"/>`);
  const lines = slide.edges.filter((e) => shown.has(e.id));
  // A head for each colour its lines have
  const paint = (e: typeof lines[number]) => marked.has(e.id) ? ACCENT : ink(e) ?? LINE;
  const colours = [...new Set(lines.map(paint))];
  const ends = [...new Set(lines.flatMap((e) => e.heads))].map((h) => head(h)).filter((h) => !!h);
  const markers = ends.flatMap((h) => colours.map((c, i) => marker(`${name}-${h.name}-${i}`, h, c)));
  const edges = lines.map((e) => {
    const route = routes.get(e.id)!;
    const colour = paint(e);
    const stroke = `stroke:${colour};stroke-width:${marked.has(e.id) ? 2.5 : 1.5}${!ink(e) && !marked.has(e.id) ? ";stroke-opacity:.55" : ""}`;
    const dash = dashes(e.dash) ? `;stroke-dasharray:${dashes(e.dash)}` : "";
    const at = (h: string, side: string) => head(h) ? ` marker-${side}="url(#${name}-${h}-${colours.indexOf(colour)})"` : "";
    return `<path d="${path(route.points)}" style="fill:none;${stroke}${dash}"`
      + `${at(e.heads[0], "start")}${at(e.heads[1], "end")}/>`;
  });
  const labels = labelled.map((l) => `<text x="${l.x}" y="${l.y}" style="fill:${INK};fill-opacity:.7;font-size:16px" `
    + `text-anchor="middle" dominant-baseline="central">${escape(l.text)}</text>`);
  // Holders under the edges, the rest over them
  const holders = new Set(slide.nodes.map((n) => n.parent));
  const drawn = (held: boolean) => depthwise(slide.nodes)
    .filter((n) => shown.has(n.id) && holders.has(n.id) === held && shape(n) !== "point")
    .map((n) => card(boxes.get(n.id)!, n, marked.has(n.id), held));

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w)}" height="${Math.round(h)}" `
      + `role="img" style="font-family:var(--mm-font, system-ui, sans-serif);text-rendering:geometricPrecision">`,
    `<title>${escape(slide.title)}</title>`,
    `<defs>${markers.join("")}<mask id="${gaps}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">`
      + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/>${cuts.join("")}</mask></defs>`,
    ...drawn(true), `<g mask="url(#${gaps})">`, ...edges, "</g>", ...drawn(false), ...labels, "</svg>",
  ].join("\n");
}


// A plot's still: its size, and its words', to read when it is drawn small
const PLOT = { w: 960, h: 560, font: 22 };

/** A slide's plot at a step. */
function plotted(slide: Slide, step: number): string {
  const { w, h, font } = PLOT;
  const { svg } = draw(slide.plot!, w, h, font, marks(slide), looks(slide, frame(slide, step)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${w + MARGIN * 2} ${h + MARGIN * 2}" width="${w + MARGIN * 2}" height="${h + MARGIN * 2}" `
    + `role="img" style="font-family:var(--mm-font, system-ui, sans-serif);text-rendering:geometricPrecision">\n<title>${escape(slide.title)}</title>${svg}\n</svg>`;
}


/** `slide` whole, as its overview shows it: its last frame with nothing marked, or every card of a slide of cards (whose
 *  last build may have opened one), or every line of a plot; a figure's picture. */
export function whole(slide: Slide, name: string, drawing?: Sketch): string {
  if (slide.figure) return image(slide.figure);
  if (slide.plot) return plotted({ ...slide, builds: [] }, 0);
  return carded(slide.layout) ? cards({ ...slide, builds: [], focus: [] }, 0) : still({ ...slide, builds: slide.builds.map((b) => ({ ...b, mark: [] })) }, slide.builds.length, name, drawing);
}


/** A node's card: its box shaped by its role, an identity edge on its left in its hue, ringed when
 *  marked; its label from the left, its status and kind under it, its icon at the right; a holder's at its top, and a card of text's
 *  at its top, its body under it, as text. */
function card(b: Box, n: Node, mark: boolean, holder: boolean): string {
  const form = shape(n);
  const radius = form === "actor" ? Math.min(b.h / 2, 32) : 6;
  const dash = form === "note" ? "stroke-dasharray:5 4;" : "";
  const hued = tint(n);
  const own = hued?.stroke ?? STROKE;
  const plain = form === "block";
  const ring = mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${plain ? LINE : own};stroke-width:1`;
  const fill = form === "note" ? "none" : FILL;
  // Before two more slides, each narrower and further up; whole, so what is behind does not show through
  const slides = n.deck ? [2, 1].map((i) => `<rect x="${b.x + i * 6}" y="${b.y - i * 5}" width="${b.w - i * 12}" height="24" rx="4" style="fill:var(--mm-ground, var(--mnd-surface, #fff));stroke:${i === 1 ? own : STROKE};stroke-width:1"/>`).join("")
    + `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${radius}" style="fill:var(--mm-ground, var(--mnd-surface, #fff))"/>` : "";
  const box = slides + `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${radius}" style="fill:${fill};${dash}${ring}"/>`
    + (plain ? edge(b, radius, mark ? ACCENT : own) : "")
    // A thick border: it holds more than is drawn
    + (n.holds && !holder ? `<rect x="${b.x + 1.5}" y="${b.y + 1.5}" width="${b.w - 3}" height="${b.h - 3}" rx="${radius - 1.5}" style="fill:none;stroke:${mark ? ACCENT : own};stroke-width:3"/>` : "");

  // The label from the left, its status and kind under it, and its icon at the right, as tall as both; a given
  // size (a generated deck's) and a holder's head draw smaller, to fit
  const given = !!(n.w && n.h);
  const font = given ? 13 : 20;
  const pad = given ? 10 : n.end ? 16 : 18;
  const x = b.x + pad;
  const worn = !!(n.kind || n.status);
  const glyph = (d: string, gx: number, y: number, px: number, colour: string, faint: number, weight = WEIGHT) => `<g transform="translate(${gx} ${y - px / 2}) scale(${px / GRID})" `
    + `style="fill:none;color:${INK};stroke:${colour};stroke-opacity:${faint};stroke-width:${weight};stroke-linecap:round;stroke-linejoin:round">${drawn(d)}</g>`;
  const line = (y: number, px = font) => (n.end ? "" : glyph(icon(n), b.x + b.w - pad - px, y + (px > font ? font * .4 : 0), px, hued?.stroke ?? INK, .9))
    + `<text x="${x}" y="${y}" style="fill:${INK};font-size:${font}px;font-weight:${form === "note" ? 400 : 600}" dominant-baseline="central">${escape(n.label)}</text>`;
  const small = font * .65;
  const word = (y: number) => (n.status ? glyph(status_icon(n.status), x, y, small, INK, .7, WEIGHT * 1.4) : "")
    + (n.kind ? `<text x="${x + (n.status ? small * 1.4 : 0)}" y="${y}" style="fill:${INK};`
    + `fill-opacity:.6;font-size:${small}px;letter-spacing:.04em" dominant-baseline="central">${escape(n.kind)}</text>` : "");
  if (holder) return box + line(b.y + (given ? 4 : 12) + font / 2 + 2);
  if (!n.body && n.holds) {
    const mid = b.y + HEIGHT / 2;
    return box + line(mid - (worn ? font * .45 : 0), worn ? font * 1.8 : font) + (worn ? word(mid + font * .7) : "") + within(n).map((k, i) => {
      const y = b.y + HEIGHT + i * HELD;
      return `<rect x="${b.x + 14}" y="${y}" width="${b.w - 26}" height="${HELD - 4}" rx="3" style="fill:${FILL};stroke:${LINE};stroke-opacity:.3"/>`
        + `<path d="M${b.x + 15} ${y}v${HELD - 4}" style="stroke:${tint(k)?.stroke ?? STROKE};stroke-width:2"/>`
        + `<text x="${b.x + 24}" y="${y + HELD / 2 - 2}" style="fill:${INK};fill-opacity:.8;font-size:13px" dominant-baseline="central">${escape(k.name)}</text>`;
    }).join("");
  }
  if (!n.body) return box + line(b.y + b.h / 2 - (worn ? font * .45 : 0), worn ? font * 1.8 : font) + (worn ? word(b.y + b.h / 2 + font * .7) : "");
  return box + line(b.y + 28)
    + set(markdown(n.body), { x, y: b.y + 48, w: b.w - 36, h: b.h - 60 }, { size: 16, colour: INK, faded: true }, 22);
}


/** A card's left edge, 3 wide, following its box's rounded corners. */
function edge({ x, y, h }: Box, r: number, colour: string): string {
  return `<path d="M${x + r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + r} ${y + h}`
    + `A${r - 3} ${r} 0 0 1 ${x + 3} ${y + h - r}V${y + r}A${r - 3} ${r} 0 0 1 ${x + r} ${y}Z" style="fill:${colour};stroke:none"/>`;
}
