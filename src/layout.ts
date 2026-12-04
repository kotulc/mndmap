/** A slide's drawing placed: given positions as written, else layers along its edges (dagre). Each
 *  node is sized from its label. */
import dagre from "@dagrejs/dagre";
import type { Node, Slide } from "./deck";


export type Box = { x: number; y: number; w: number; h: number };

// A letter's width and a node's padding, height and least width, in pixels
const LETTER = 8.2;
const PAD = 36;
const HEIGHT = 52;
const LEAST = 120;


/** Where each node of `slide` is drawn, by id: its top-left corner and size. */
export function place(slide: Slide): Map<string, Box> {
  const size = (n: Node) => ({ w: Math.max(LEAST, Math.round(n.label.length * LETTER + PAD)), h: HEIGHT });
  if (slide.nodes.every((n) => n.at)) {
    return new Map(slide.nodes.map((n) => [n.id, { x: n.at![0], y: n.at![1], ...size(n) }]));
  }
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: slide.layout === "down" ? "TB" : "LR", nodesep: 36, ranksep: 90, marginx: 20, marginy: 20 });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of slide.nodes) g.setNode(n.id, { width: size(n).w, height: size(n).h });
  for (const e of slide.edges) g.setEdge(e.from, e.to);
  dagre.layout(g);
  return new Map(slide.nodes.map((n) => {
    const { x, y, width, height } = g.node(n.id);
    return [n.id, { x: x - width / 2, y: y - height / 2, w: width, h: height }];
  }));
}
