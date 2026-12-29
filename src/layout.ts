/** A drawing placed: given positions as written, else layers along its edges (dagre), each edge
 *  routed round the nodes between its ends with room kept for its label. A slide using the deck's
 *  drawing keeps that drawing's places. Each node is sized from its label. */
import dagre from "@dagrejs/dagre";
import type { Edge, Node, Sketch, Tagged } from "./deck";
import { wide } from "./lines";
import { squared } from "./square";


export type Box = { x: number; y: number; w: number; h: number };
export type Point = { x: number; y: number };

/** An edge's line at rest: the points it passes through, end to end, and where its label sits;
 *  `given` when drawn as written, `squared` when laid out along the axes. */
export type Route = { points: Point[]; label: Point; given?: boolean; squared?: boolean };

export type Drawing = { boxes: Map<string, Box>; routes: Map<string, Route> };

// A letter's width (labels at 20px) and a node's padding, height and least width, in pixels; an edge
// label's letter (at 16px). Sized so a still read at article width keeps its text legible
export const LETTER = 11.4;
const PAD = 60;
export const HEIGHT = 64;
// What an icon as tall as a label and the line under it takes over a small one's room
const BADGED = 22;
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


/** Where each node of `slide` is drawn and each edge's route, by id, as `placed` below says; a route not given is squared,
 *  round the cards as they stand. */
export function place(given: Sketch & { use?: boolean }, shared?: Drawing, upright = false): Drawing {
  const { boxes, routes } = placed(given, shared, upright);
  const by = new Map(given.nodes.map((n) => [n.id, n]));
  const held = holding(given.nodes);
  const loose = given.edges.filter((e) => !routes.get(e.id)!.given && !routes.get(e.id)!.squared && e.from !== e.to);
  if (!loose.length) return { boxes, routes };
  const names = [...held].flatMap((id) => {
    const { x, y, w } = boxes.get(id)!;
    return [{ x, y, w: Math.min(w, wide(by.get(id)!.label, 20, true) + NAMED), h: OVER }, { x: x + w - NAMED, y, w: NAMED, h: OVER }];
  });
  const runs = loose.map((e) => {
    const holder = by.get(e.from)?.parent;
    return { id: e.id, from: e.from, to: e.to, ...(e.label && { label: { w: e.label.length * SMALL + 12, h: 22 } }),
      ...(holder && holder === by.get(e.to)?.parent && boxes.has(holder) && { inside: boxes.get(holder)! }) };
  });
  const solid = given.nodes.filter((n) => !held.has(n.id)).map((n) => boxes.get(n.id)!);
  const way = given.nodes.every((n) => n.at) ? spread([...boxes.values()]) : direction(given, upright);
  for (const [id, route] of squared(runs, boxes, solid, names, way)) routes.set(id, { ...route, squared: true });
  return { boxes, routes };
}

/** The way a drawing given its places runs: the longer. */
function spread(boxes: Box[]): "right" | "down" {
  const span = (at: "x" | "y") => Math.max(...boxes.map((b) => b[at])) - Math.min(...boxes.map((b) => b[at]));
  return span("y") > span("x") ? "down" : "right";
}


/** Where each node of `slide` is drawn (its top-left corner and size) and each edge's route, by id;
 *  when it uses the deck's drawing, those of `shared` (the deck's placed) for what it uses. On an
 *  `upright` stage, a drawing given twice is drawn as its `portrait`. */
function placed(given: Sketch & { use?: boolean }, shared?: Drawing, upright = false): Drawing {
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

  // One that holds others is drawn round them, once they have their places
  const held = holding(slide.nodes);
  if (held.size || slide.nodes.some((n) => n.end)) return flowed(slide, held, direction(slide, upright));
  const g = slide.snug ? snug(slide, direction(slide, upright)) : layered(slide, direction(slide, upright));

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


/** The nodes that hold others. */
const holding = (nodes: Node[]) => new Set(nodes.flatMap((n) => n.parent && nodes.some((p) => p.id === n.parent) ? [n.parent] : []));

// The room a holder keeps round what it holds, and over it for its own name
const ROUND = 24;
const OVER = 46;
// The room beside its name and its icon, and between it and an end
const NAMED = 44;
const CLEAR = 30;

/** Layers of all but the holders, the `end` nodes in the first and the last; then each holder round what it holds
 *  and the lines between, from the inside out. */
function flowed(slide: Sketch, held: Set<string>, way: "right" | "down"): Drawing {
  const nodes = slide.nodes.filter((n) => !held.has(n.id));
  const loose = slide.edges.filter((e) => !held.has(e.from) && !held.has(e.to));
  const own = { ...slide, nodes, edges: loose };
  const g = nodes.some((n) => n.end) ? layered(own, way, nodes, "network-simplex", true) : slide.snug ? snug(own, way) : layered(own, way);
  const boxes = new Map(nodes.map((n) => { const { x, y, width, height } = g.node(n.id); return [n.id, { x: x - width / 2, y: y - height / 2, w: width, h: height }]; }));
  const routes = new Map<string, Route>(loose.map((e) => { const { points, x, y } = g.edge(e.from, e.to); return [e.id, { points, label: x === undefined ? middle(points) : { x, y } }]; }));
  for (const n of depthwise(slide.nodes).reverse().filter((n) => held.has(n.id))) {
    const inside = slide.nodes.filter((k) => k.parent === n.id);
    const ids = new Set(inside.map((k) => k.id));
    const at = [...inside.map((k) => boxes.get(k.id)!), ...loose.filter((e) => ids.has(e.from) && ids.has(e.to)).flatMap((e) => routes.get(e.id)!.points.map((p) => ({ ...p, w: 0, h: 0 })))];
    // A line that passes through on its way in or out bends inside it too
    const [left, right] = [Math.min(...at.map((b) => b.x)), Math.max(...at.map((b) => b.x + b.w))];
    const [top, foot] = [Math.min(...at.map((b) => b.y)), Math.max(...at.map((b) => b.y + b.h))];
    const through = loose.filter((e) => ids.has(e.from) !== ids.has(e.to)).flatMap((e) => routes.get(e.id)!.points);
    const across = way === "right" ? through.filter((p) => p.x > left && p.x < right).map((p) => p.y) : through.filter((p) => p.y > top && p.y < foot).map((p) => p.x);
    const [x0, x1, y0, y1] = way === "right" ? [left, right, Math.min(top, ...across), Math.max(foot, ...across)] : [Math.min(left, ...across), Math.max(right, ...across), top, foot];
    // Drawn down, lines come in through its head: it is as wide as keeps its name and its icon out of their way
    const heads = way === "down" ? loose.filter((e) => ids.has(e.to) && !ids.has(e.from)).flatMap((e) => routes.get(e.id)!.points.filter((p) => p.y <= y0).map((p) => p.x)) : [];
    const from = Math.min(x0 - ROUND, ...(heads.length ? [Math.min(...heads) - wide(n.label, 20, true) - NAMED] : []));
    const to = Math.max(x1 + ROUND, ...(heads.length ? [Math.max(...heads) + NAMED] : []));
    boxes.set(n.id, { x: from, y: y0 - OVER, w: to - from, h: y1 - y0 + OVER + ROUND });
  }
  // The ends stand clear of all that is drawn round the rest, and their lines with them
  const [first, last] = way === "right" ? ["x", "w"] as const : ["y", "h"] as const;
  const round = [...held].map((id) => boxes.get(id)!);
  for (const n of round.length ? nodes.filter((n) => n.end) : []) {
    const b = boxes.get(n.id)!;
    const by = n.end === "in" ? Math.min(0, Math.min(...round.map((r) => r[first])) - CLEAR - b[first] - b[last]) : Math.max(0, Math.max(...round.map((r) => r[first] + r[last])) + CLEAR - b[first]);
    if (!by) continue;
    boxes.set(n.id, { ...b, [first]: b[first] + by });
    for (const e of loose.filter((e) => e.from === n.id || e.to === n.id)) {
      const route = routes.get(e.id)!;
      const at = e.from === n.id ? 0 : route.points.length - 1;
      routes.set(e.id, { ...route, points: route.points.map((p, i) => i === at ? { ...p, [first]: p[first] + by } : p) });
    }
  }
  for (const e of slide.edges) if (!routes.has(e.id)) routes.set(e.id, straight(boxes, e));
  return { boxes, routes };
}


/** Layers along the edges; a labelled edge holds its label's room between them. */
function layered(slide: Sketch, way: "right" | "down", nodes = slide.nodes, ranker = "network-simplex", ended = false) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: way === "down" ? "TB" : "LR", nodesep: ended ? 26 : 36, ranksep: ended ? 40 : slide.snug ? 60 : 90, marginx: 20, marginy: 20, ranker });
  for (const n of nodes) g.setNode(n.id, { width: size(n).w, height: size(n).h });
  for (const e of slide.edges) {
    g.setEdge(e.from, e.to, e.label ? { width: e.label.length * SMALL + 12, height: 20, labelpos: "c" } : {});
  }
  // Every other node is held between the ends by two that are not drawn
  if (ended) {
    for (const side of ["in", "out"]) g.setNode(`:${side}`, { width: 0, height: 0 });
    for (const n of nodes) {
      if (n.end !== "out") g.setEdge(":in", n.id, { minlen: n.end ? 1 : 2, weight: n.end ? 50 : 0 });
      if (n.end !== "in") g.setEdge(n.id, ":out", { minlen: n.end ? 1 : 2, weight: n.end ? 50 : 0 });
    }
  }
  dagre.layout(g);
  return g;
}


// The shape of a stage each way, and the most nodes every first is tried for
const WIDER = 2.1;
const TALLER = .75;
const TRIED = 16;

/** The layers that draw largest on a stage: where lines run in circles, which node comes first decides how
 *  many layers there are, so each is tried first. The earliest wins among equals, so a drawing holds still. */
function snug(slide: Sketch, way: "right" | "down") {
  const shape = way === "down" ? TALLER : WIDER;
  const scale = (g: ReturnType<typeof layered>) => { const { width = 1, height = 1 } = g.graph(); return Math.min(shape / width, 1 / height); };
  let best = layered(slide, way);
  if (slide.nodes.length > TRIED) return best;
  for (let i = 0; i < slide.nodes.length; i++) for (const ranker of ["network-simplex", "longest-path"]) {
    const next = layered(slide, way, [...slide.nodes.slice(i), ...slide.nodes.slice(0, i)], ranker);
    if (scale(next) > scale(best) * 1.02) best = next;
  }
  return best;
}


/** The height of a small card inside a card, and those drawn: three at most, or two and how many more there are. */
export const HELD = 24;
export function within({ holds = [] }: Node): Tagged[] {
  return holds.length > 3 ? [...holds.slice(0, 2), { name: `${holds.length - 2} more` }] : holds;
}


/** A node's size: as given, else from its label, and its body's lines when it has one (estimated,
 *  unrendered). */
function size(n: Node) {
  if (n.w && n.h) return { w: n.w, h: n.h };
  // An end is a word or two
  if (n.end) return { w: Math.round(wide(n.label, 20, true) + 36), h: 46 };
  const w = n.w ?? Math.max(n.body ? WIDE : LEAST, Math.round(Math.max(n.label.length * LETTER, wide(n.label, 20, true), wide(n.kind ?? "", 13)) + PAD + (n.kind || n.status ? BADGED : 0)));
  if (!n.body) return n.holds ? { w: Math.max(w, ...within(n).map((k) => Math.round(wide(k.name, 13)) + 52)), h: n.h ?? HEIGHT + within(n).length * HELD + 10 } : { w, h: n.h ?? HEIGHT };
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


/** A route as an SVG path, straight from point to point. */
export const path = (points: Point[]): string => points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");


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
