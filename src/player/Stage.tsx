/** A slide drawn on React Flow at one frame: its nodes moved into place from the last slide, items
 *  not yet built hidden, marks ringed, edges along their routes, and the camera eased to the frame's
 *  focus. The reader only watches: nothing is dragged or picked; a pinch or a double tap zooms in
 *  (a drawing given wide stays readable on a phone), and the next step frames it again. */
import { Position, ReactFlow, useStore, type NodeHandle } from "@xyflow/react";
import { useId, useMemo, useRef } from "react";
import type { Edge, Node as Item, Sketch, Slide } from "../deck";
import type { Frame } from "../frame";
import { dashes, head, icon, marker, shape, tint } from "../glyphs";
import { depthwise, direction, place, type Box } from "../layout";
import { lights } from "../lights";
import { useCamera } from "./camera";
import { Card, type CardNode } from "./Card";
import { follow, Line, type LineEdge } from "./Line";
import { useMorph } from "./motion";
import { useTouch } from "./touch";


// How long a slide's move and the camera's take
const MOVE = 900;
// How much larger a drawing must draw down than right before it turns
const BIAS = 1.1;

const NODES = { card: Card };
const EDGES = { line: Line };
// A node's size and handles given, not measured: a node remade each frame of a move keeps its edges
const HANDLES = [
  { type: "source", position: Position.Right, x: 0, y: 0 },
  { type: "target", position: Position.Left, x: 0, y: 0 },
] satisfies NodeHandle[];
// React Flow is MIT licensed; its corner mark is hidden (the user, 2026-12-05)
const PRO = { hideAttribution: true };


export function Stage({ slide, drawing, frame, still }: { slide: Slide; drawing: Sketch; frame: Frame; still: boolean }) {
  // A laid-out drawing (`auto`) runs whichever way draws it larger on this stage: down on a phone
  // held up, else right
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const ways = useMemo(() => [false, true].map((up) => {
    const shared = place(drawing, undefined, up);
    return { shared, ...place(slide, shared, up) };
  }), [slide, drawing]);
  const upright = scale(ways[1]!.boxes, width, height) > scale(ways[0]!.boxes, width, height) * BIAS;
  const { boxes: target, routes } = ways[upright ? 1 : 0]!;
  const { drawn, leaving } = useMorph(target, still ? 0 : MOVE);
  const items = useRef(new Map<string, Item>());
  for (const n of slide.nodes) items.current.set(n.id, n);
  const holders = new Set(slide.nodes.map((n) => n.parent));
  const ids = `mm${useId().replace(/[^\w-]/g, "")}`;

  // Each item's look in this frame (src/lights.ts)
  const looks = useMemo(() => lights(frame, [...slide.nodes, ...slide.edges]), [frame, slide]);
  const state = (id: string) => looks.get(id)?.className ?? "";
  const card = (id: string, box: Box, className: string): CardNode => {
    const n = items.current.get(id)!;
    return {
      id, type: "card", position: { x: box.x, y: box.y }, className, width: box.w, height: box.h, handles: HANDLES,
      // A holder sits under the edges, so the lines between what it holds show
      ...(holders.has(id) && { zIndex: -1 }),
      data: {
        label: n.label, body: n.body, kind: n.kind, icon: icon(n), shape: shape(n), hue: n.hue, holder: holders.has(id),
        given: !!(n.w && n.h), down: direction(slide, upright) === "down", size: n.size,
      },
    };
  };
  // Holders first, so drawn under what they hold
  const order = new Map(depthwise(slide.nodes).map((n, i) => [n.id, i]));
  const placed = [...drawn].sort(([a], [b]) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  const nodes = [...placed.map(([id, box]) => card(id, box, state(id))),
    ...[...leaving].map(([id, box]) => card(id, box, "mm-leaving"))];
  // Edges: each along its route, bent to where its ends are drawn now
  const ends = (e: Edge, boxes: Map<string, Box>): [Box, Box] => [boxes.get(e.from)!, boxes.get(e.to)!];
  // A head wears its line's colour: the accent when marked, else its hue's, else the line's
  const paint = (e: Edge) => frame.marked.has(e.id) ? "on" : e.hue !== undefined ? `h${e.hue}` : "line";
  const end = (e: Edge, name: string) => head(name) && `${ids}-${name}-${paint(e)}`;
  const edges: LineEdge[] = slide.edges.map((e) => ({
    id: e.id, type: "line", source: e.from, target: e.to, label: e.label || undefined, className: state(e.id),
    markerStart: end(e, e.heads[0]), markerEnd: end(e, e.heads[1]),
    style: { strokeDasharray: dashes(e.dash), ...(e.hue !== undefined && { stroke: tint(e.hue).stroke, strokeOpacity: 1 }) },
    data: {
      ...(drawn.has(e.from) && drawn.has(e.to) ? follow(routes.get(e.id)!, ends(e, target), ends(e, drawn)) : routes.get(e.id)!),
      now: !still && !!looks.get(e.id)?.now, flow: e.flow,
    },
  }));

  // Each head the slide's edges draw, as a marker in each colour its edges need
  const colours: Record<string, string> = { line: "var(--mm-line)", on: "var(--mm-accent)" };
  for (const e of slide.edges) if (e.hue !== undefined) colours[`h${e.hue}`] = tint(e.hue).stroke;
  const used = [...new Set(slide.edges.flatMap((e) => e.heads))].map(head).filter((h) => !!h);
  const markers = used.flatMap((h) => Object.entries(colours).map(([k, c]) => marker(`${ids}-${h.name}-${k}`, h, c))).join("");

  useCamera(target, frame, still ? 0 : MOVE);
  const touch = useTouch();
  return (<div className="mm-touch" {...touch}>
    <svg className="mm-markers" aria-hidden><defs dangerouslySetInnerHTML={{ __html: markers }} /></svg>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} nodesDraggable={false} nodesConnectable={false}
      elementsSelectable={false} nodesFocusable={false} edgesFocusable={false} panOnDrag={false} zoomOnScroll={false}
      zoomOnPinch={false} zoomOnDoubleClick={false}
      preventScrolling={false} minZoom={0.1} proOptions={PRO} />
  </div>);
}


/** The scale `boxes` fit a `width` by `height` stage at; 0 before the stage is measured. */
function scale(boxes: Map<string, Box>, width: number, height: number): number {
  const all = [...boxes.values()];
  if (!all.length || !width || !height) return 0;
  const w = Math.max(...all.map((b) => b.x + b.w)) - Math.min(...all.map((b) => b.x));
  const h = Math.max(...all.map((b) => b.y + b.h)) - Math.min(...all.map((b) => b.y));
  return Math.min(width / w, height / h);
}
