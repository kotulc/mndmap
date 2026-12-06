/** A frame drawn as a still: one SVG of a slide at one step, without React or React Flow, for pages,
 *  previews and the CLI. Colours come from the player's tokens when the page sets them, else from an
 *  mndsite page's, else from the text colour, so an inlined still follows the page's theme. */
import { curveBasis, line } from "d3-shape";
import type { Node, Sketch, Slide } from "./deck";
import { frame } from "./frame";
import { place, SMALL, type Box, type Point } from "./layout";
import { escape, markdown } from "./markdown";


// Room round the drawing, and the colours a still draws with
const MARGIN = 24;
const INK = "var(--mm-ink, var(--site-gray-900, currentColor))";
const LINE = "var(--mm-line, currentColor)";
const ACCENT = "var(--mm-accent, var(--site-primary-600, #2563eb))";
// A node is raised off the ground: filled and outlined a shade stronger than the lines
const FILL = "var(--mm-node, color-mix(in oklab, currentColor 8%, transparent))";
const STROKE = "var(--mm-stroke, color-mix(in oklab, currentColor 55%, transparent))";

const curve = line<Point>().x((p) => p.x).y((p) => p.y).curve(curveBasis);


/** `slide` at `step` as SVG text, its ids prefixed with `name`; framed on the whole slide, so its
 *  stills line up when flipped through. `drawing` is the deck's, for a slide that uses it. */
export function still(slide: Slide, step: number, name: string, drawing?: Sketch): string {
  const { boxes, routes } = place(slide, drawing && place(drawing));
  const { shown, marked } = frame(slide, step);
  const arrow = `${name}-arrow`;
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
  const edges = slide.edges.filter((e) => shown.has(e.id)).map((e) => {
    const route = routes.get(e.id)!;
    const stroke = marked.has(e.id) ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${LINE};stroke-opacity:.55;stroke-width:1.5`;
    return `<path d="${curve(route.points)}" style="fill:none;${stroke}" marker-end="url(#${arrow})"/>`;
  });
  const labels = labelled.map((l) => `<text x="${l.x}" y="${l.y}" style="fill:${INK};fill-opacity:.7;font-size:16px" `
    + `text-anchor="middle" dominant-baseline="central">${escape(l.text)}</text>`);
  const nodes = slide.nodes.filter((n) => shown.has(n.id)).map((n) => card(boxes.get(n.id)!, n, marked.has(n.id)));

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${Math.round(w)}" height="${Math.round(h)}" `
      + `role="img" style="font-family:var(--mm-font, system-ui, sans-serif)">`,
    `<title>${escape(slide.title)}</title>`,
    `<defs><marker id="${arrow}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">`
      + `<path d="M0,0 L10,5 L0,10 z" style="fill:${LINE};fill-opacity:.7"/></marker>`
      + `<mask id="${gaps}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">`
      + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/>${cuts.join("")}</mask></defs>`,
    `<g mask="url(#${gaps})">`, ...edges, "</g>", ...nodes, ...labels, "</svg>",
  ].join("\n");
}


/** A node's card: its box shaped by its kind, ringed when marked, its label in the middle; or, with
 *  a body, its label at the top and the body's Markdown under it, as HTML in the SVG. */
function card(b: Box, { label, body, kind }: Node, mark: boolean): string {
  const radius = kind === "actor" ? b.h / 2 : kind === "file" ? 2 : 8;
  const dash = kind === "note" ? "stroke-dasharray:5 4;" : "";
  const ring = mark ? `stroke:${ACCENT};stroke-width:2.5` : `stroke:${STROKE};stroke-width:1.5`;
  const weight = kind === "note" ? 400 : 600;
  const box = `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${radius}" style="fill:${FILL};${dash}${ring}"/>`;
  const text = (y: number) => `<text x="${b.x + b.w / 2}" y="${y}" style="fill:${INK};font-size:20px;font-weight:${weight}" `
    + `text-anchor="middle" dominant-baseline="central">${escape(label)}</text>`;
  if (!body) return box + text(b.y + b.h / 2);
  return box + text(b.y + 28) + `<foreignObject x="${b.x + 22}" y="${b.y + 48}" width="${b.w - 44}" height="${b.h - 60}">`
    + `<div xmlns="http://www.w3.org/1999/xhtml" style="color:${INK};opacity:.75;font-size:16px;line-height:22px">`
    + `${xhtml(body)}</div></foreignObject>`;
}


/** A body's Markdown as XHTML, so the still also reads as XML: void tags closed, blocks spaced. */
function xhtml(body: string): string {
  return markdown(body).replace(/<(br|hr|img)([^>]*?)\s*\/?>/g, "<$1$2/>")
    .replace(/<(ul|ol)>/g, '<$1 style="margin:0;padding-left:1.2em">').replace(/<p>/g, '<p style="margin:0 0 6px">');
}
