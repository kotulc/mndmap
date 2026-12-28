/** A frame drawn as a still: one SVG of a slide at one step, without React or React Flow, for pages,
 *  previews and the CLI. Colours come from the player's tokens when the page sets them, else from an
 *  mndsite page's, else from the text colour, so an inlined still follows the page's theme. */
import { curveBasis, curveLinear, line } from "d3-shape";
import { carded, type Node, type Sketch, type Slide } from "./deck";
import { image } from "./figure";
import { frame } from "./frame";
import { dashes, GRID, head, icon, ink, marker, shape, status_icon, tint, WEIGHT } from "./glyphs";
import { depthwise, place, SMALL, type Box, type Point } from "./layout";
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

// A laid-out route is smoothed; a given one is drawn as written
const smooth = line<Point>().x((p) => p.x).y((p) => p.y).curve(curveBasis);
const exact = line<Point>().x((p) => p.x).y((p) => p.y).curve(curveLinear);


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
  const ends = new Set(lines.flatMap((e) => e.heads));
  const markers = [...ends].map((h) => head(h)).filter((h) => !!h).map((h) => marker(`${name}-${h.name}`, h, LINE));
  const edges = lines.map((e) => {
    const route = routes.get(e.id)!;
    const colour = marked.has(e.id) ? ACCENT : ink(e) ?? LINE;
    const stroke = `stroke:${colour};stroke-width:${marked.has(e.id) ? 2.5 : 1.5}${!ink(e) && !marked.has(e.id) ? ";stroke-opacity:.55" : ""}`;
    const dash = dashes(e.dash) ? `;stroke-dasharray:${dashes(e.dash)}` : "";
    const at = (h: string, side: string) => head(h) ? ` marker-${side}="url(#${name}-${h})"` : "";
    return `<path d="${(route.given ? exact : smooth)(route.points)}" style="fill:none;${stroke}${dash}"`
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


/** `slide` whole, as its overview shows it: its last frame, or every card of a slide of cards (whose
 *  last build may have opened one), or every line of a plot; a figure's picture. */
export function whole(slide: Slide, name: string, drawing?: Sketch): string {
  if (slide.figure) return image(slide.figure);
  if (slide.plot) return plotted({ ...slide, builds: [] }, 0);
  return carded(slide.layout) ? cards({ ...slide, builds: [], focus: [] }, 0) : still(slide, slide.builds.length, name, drawing);
}


/** A node's card: its box shaped by its role, an identity edge on its left in its hue, ringed when
 *  marked; its icon and label from the left, its status's icon and kind's word over them; a holder's at its top, and a card of text's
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
  const box = `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${radius}" style="fill:${fill};${dash}${ring}"/>`
    + (plain ? edge(b, radius, mark ? ACCENT : own) : "");

  // The icon and label as one line, from the left; a given size (a generated deck's)
  // and a holder's head draw smaller, to fit
  const font = holder || n.w && n.h ? 13 : 20;
  const x = b.x + (font === 13 ? 10 : 18);
  const line = (y: number) => {
    const gap = font * 1.4;
    return `<path d="${icon(n)}" transform="translate(${x} ${y - font / 2}) scale(${font / GRID})" `
      + `style="fill:none;stroke:${hued?.stroke ?? INK};stroke-opacity:.8;stroke-width:${WEIGHT};stroke-linecap:round;stroke-linejoin:round"/>`
      + `<text x="${x + gap}" y="${y}" style="fill:${INK};font-size:${font}px;font-weight:${form === "note" ? 400 : 600}" `
      + `dominant-baseline="central">${escape(n.label)}</text>`;
  };
  // The status's icon and the kind's word over them, small and dim
  const small = font * .65;
  const badge = (y: number) => n.status ? `<path d="${status_icon(n.status)}" transform="translate(${x} ${y - small / 2}) `
    + `scale(${small / GRID})" style="fill:none;stroke:${INK};stroke-opacity:.7;stroke-width:${WEIGHT * 1.4};`
    + `stroke-linecap:round;stroke-linejoin:round"><title>${n.status}</title></path>` : "";
  const word = (y: number) => badge(y) + (n.kind ? `<text x="${x + (n.status ? small * 1.4 : 0)}" y="${y}" style="fill:${INK};`
    + `fill-opacity:.6;font-size:${small}px;letter-spacing:.04em" dominant-baseline="central">${escape(n.kind)}</text>` : "");
  if (holder) return box + line(b.y + 4 + font / 2 + 2);
  if (!n.body) return box + word(b.y + b.h / 2 - font * .8) + line(b.y + b.h / 2 + (n.kind || n.status ? font * .4 : 0));
  return box + line(b.y + 28)
    + set(markdown(n.body), { x, y: b.y + 48, w: b.w - 36, h: b.h - 60 }, { size: 16, colour: INK, faded: true }, 22);
}


/** A card's left edge, 3 wide, following its box's rounded corners. */
function edge({ x, y, h }: Box, r: number, colour: string): string {
  return `<path d="M${x + r} ${y}A${r} ${r} 0 0 0 ${x} ${y + r}V${y + h - r}A${r} ${r} 0 0 0 ${x + r} ${y + h}`
    + `A${r - 3} ${r} 0 0 1 ${x + 3} ${y + h - r}V${y + r}A${r - 3} ${r} 0 0 1 ${x + r} ${y}Z" style="fill:${colour};stroke:none"/>`;
}
