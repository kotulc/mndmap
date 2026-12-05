/** A drawing placed: given positions as written, else layers along its edges (dagre), each edge
 *  routed round the nodes between its ends with room kept for its label. A slide using the deck's
 *  drawing keeps that drawing's places. Each node is sized from its label. */
import dagre from "@dagrejs/dagre";
import type { Edge, Node, Sketch } from "./deck";


export type Box = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };

/** An edge's line at rest: the points it passes through, end to end, and where its label sits. */
export type Route = { points: Point[]; label: Point };

export type Drawing = { boxes: Map<string, Box>; routes: Map<string, Route> };

// A letter's width and a node's padding, height and least width, in pixels; an edge label's letter
const LETTER = 8.2;
const PAD = 36;
const HEIGHT = 52;
const LEAST = 120;
const SMALL = 7.4;


/** Where each node of `slide` is drawn (its top-left corner and size) and each edge's route, by id;
 *  when it uses the deck's drawing, those of `shared` (the deck's placed) for what it uses. */
export function place(slide: Sketch & { use?: boolean }, shared?: Drawing): Drawing {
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
  g.setGraph({ rankdir: slide.layout === "down" ? "TB" : "LR", nodesep: 36, ranksep: 90, marginx: 20, marginy: 20 });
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


/** A node's size, from its label. */
function size(n: Node) {
  return { w: Math.max(LEAST, Math.round(n.label.length * LETTER + PAD)), h: HEIGHT };
}


/** The centre of a box. */
export function centre(b: Box): Point {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}


/** The point halfway along a route's points. */
function middle(points: Point[]): Point {
  return points[Math.floor(points.length / 2)]!;
}


/** A given drawing's edge: straight from node to node, between their borders. */
function straight(boxes: Map<string, Box>, e: Edge): Route {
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
