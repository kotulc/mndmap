/** A slide's drawing placed: given positions as written, else layers along its edges (dagre), each
 *  edge routed round the nodes between its ends with room kept for its label. Each node is sized from
 *  its label. */
import dagre from "@dagrejs/dagre";
import type { Edge, Node, Slide } from "./deck";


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


/** Where each node of `slide` is drawn (its top-left corner and size) and each edge's route, by id. */
export function place(slide: Slide): Drawing {
  const size = (n: Node) => ({ w: Math.max(LEAST, Math.round(n.label.length * LETTER + PAD)), h: HEIGHT });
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


/** The centre of a box. */
export function centre(b: Box): Point {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}


/** The point halfway along a route's points. */
function middle(points: Point[]): Point {
  return points[Math.floor(points.length / 2)]!;
}


/** A given drawing's edge: straight from centre to centre, its ends under the nodes. */
function straight(boxes: Map<string, Box>, e: Edge): Route {
  const a = centre(boxes.get(e.from)!);
  const b = centre(boxes.get(e.to)!);
  return { points: [a, b], label: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}
