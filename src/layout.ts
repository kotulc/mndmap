/** A drawing placed: given positions as written, else layers along its edges (dagre), each edge
 *  routed round the nodes between its ends with room kept for its label. A slide using the deck's
 *  drawing keeps that drawing's places. Each node is sized from its label. */
import dagre from "@dagrejs/dagre";
import type { Edge, Node, Sketch } from "./deck";


export type Box = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };

/** An edge's line at rest: the points it passes through, end to end, and where its label sits;
 *  `given` when drawn as written (straight between its points), not smoothed. */
export type Route = { points: Point[]; label: Point; given?: boolean };

export type Drawing = { boxes: Map<string, Box>; routes: Map<string, Route> };

// A letter's width (labels at 20px) and a node's padding, height and least width, in pixels; an edge
// label's letter (at 16px). Sized so a still read at article width keeps its text legible
export const LETTER = 11.4;
const PAD = 60;
const HEIGHT = 64;
const LEAST = 140;
export const SMALL = 8.6;

// A card of text: its least width, and its body's letter and line (at 16px) and padding below
const WIDE = 320;
const BODY_LETTER = 8.2;
const BODY_LINE = 22;
const BODY_PAD = 18;


/** The way a drawing runs: its own, else down on an `upright` stage and right on any other. */
export function direction(sketch: Sketch, upright = false): "right" | "down" {
  if (sketch.layout === "down" || sketch.layout === "right") return sketch.layout;
  return upright ? "down" : "right";
}


/** Where each node of `slide` is drawn (its top-left corner and size) and each edge's route, by id;
 *  when it uses the deck's drawing, those of `shared` (the deck's placed) for what it uses. On an
 *  `upright` stage, a drawing given twice is drawn as its `portrait`. */
export function place(given: Sketch & { use?: boolean }, shared?: Drawing, upright = false): Drawing {
  const turned = upright && given.nodes.length > 0 && given.nodes.every((n) => n.portrait?.at);
  const slide = turned ? {
    ...given, nodes: given.nodes.map((n) => ({ ...n, ...n.portrait })), edges: given.edges.map((e) => ({ ...e, points: e.portrait?.points, label_at: e.portrait?.label_at })),
  } : given;
  if (slide.use && shared) {
    const boxes = new Map(slide.nodes.map((n) => [n.id, shared.boxes.get(n.id) ?? { x: n.at![0], y: n.at![1], ...size(n) }]));
    return { boxes, routes: new Map(slide.edges.map((e) => [e.id, shared.routes.get(e.id) ?? straight(boxes, e)])) };
  }
  if (slide.nodes.every((n) => n.at)) {
    const boxes = new Map(slide.nodes.map((n) => [n.id, { x: n.at![0], y: n.at![1], ...size(n) }]));
    return { boxes, routes: new Map(slide.edges.map((e) => [e.id, straight(boxes, e)])) };
  }

  // Layers along the edges; a labelled edge holds its label's room between them
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: direction(slide, upright) === "down" ? "TB" : "LR", nodesep: 36, ranksep: 90, marginx: 20, marginy: 20 });
  for (const n of slide.nodes) g.setNode(n.id, { width: size(n).w, height: size(n).h });
  for (const e of slide.edges) {
    g.setEdge(e.from, e.to, e.label ? { width: e.label.length * SMALL + 12, height: 20, labelpos: "c" } : {});
  }
  dagre.layout(g);

  const boxes = new Map(slide.nodes.map((n) => {
    const { x, y, width, height } = g.node(n.id);
    return [n.id, { x: x - width / 2, y: y - height / 2, w: width, h: height }];
  }));
  const routes = new Map(slide.edges.map((e) => {
    const { points, x, y } = g.edge(e.from, e.to);
    return [e.id, { points, label: x === undefined ? middle(points) : { x, y } }];
  }));
  return { boxes, routes };
}


/** A node's size: as given, else from its label, and its body's lines when it has one (estimated,
 *  unrendered). */
function size(n: Node) {
  if (n.w && n.h) return { w: n.w, h: n.h };
  const w = n.w ?? Math.max(n.body ? WIDE : LEAST, Math.round(n.label.length * LETTER + PAD));
  if (!n.body) return { w, h: n.h ?? HEIGHT };
  const fit = Math.floor((w - PAD) / BODY_LETTER);
  const lines = n.body.trim().split("\n").reduce((sum, line) => sum + (line.trim() ? Math.ceil(line.length / fit) : 0.5), 0);
  return { w, h: n.h ?? Math.round(HEIGHT - 16 + lines * BODY_LINE + BODY_PAD) };
}


/** Nodes with each holder before what it holds, so it is drawn under them. */
export function depthwise(nodes: Node[]): Node[] {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const depth = (n: Node, seen = 0): number => n.parent && by.has(n.parent) && seen < nodes.length ? 1 + depth(by.get(n.parent)!, seen + 1) : 0;
  return [...nodes].sort((a, b) => depth(a) - depth(b));
}


/** The centre of a box. */
export function centre(b: Box): Point {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}


/** The point halfway along a route's points. */
function middle(points: Point[]): Point {
  return points[Math.floor(points.length / 2)]!;
}


/** A given drawing's edge: along its given points, else straight from node to node, between their
 *  borders; its label at its given place, else halfway. */
function straight(boxes: Map<string, Box>, e: Edge): Route {
  if (e.points) {
    const points = e.points.map(([x, y]) => ({ x, y }));
    return { points, label: e.label_at ? { x: e.label_at[0], y: e.label_at[1] } : middle(points), given: true };
  }
  const from = boxes.get(e.from)!;
  const to = boxes.get(e.to)!;
  const a = border(from, centre(to));
  const b = border(to, centre(from));
  return { points: [a, b], label: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}


/** Where the line from the centre of `box` toward `p` leaves the box. */
function border(box: Box, p: Point): Point {
  const c = centre(box);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const t = Math.min(dx ? box.w / 2 / Math.abs(dx) : Infinity, dy ? box.h / 2 / Math.abs(dy) : Infinity, 1);
  return { x: c.x + dx * t, y: c.y + dy * t };
}
