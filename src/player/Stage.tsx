/** A slide drawn on React Flow at one frame: its nodes moved into place from the last slide, items
 *  not yet built hidden, marks ringed, edges along their routes, and the camera eased to the frame's
 *  focus (closer in on a phone: `close.ts`). Cards are targets, as mndsite's are: a click (or Enter) flies the camera to one, again or
 *  on the ground back out. Nothing is dragged; a pinch or a double tap on the ground zooms in (a
 *  drawing given wide stays readable on a phone), and the next step frames it again. */
import { Position, ReactFlow, useStore, type NodeHandle } from "@xyflow/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Edge, Node as Item, Sketch, Slide } from "../deck";
import type { Frame } from "../frame";
import { dashes, head, icon, ink, marker, shape } from "../glyphs";
import { depthwise, direction, place, within, type Box } from "../layout";
import { lights } from "../lights";
import { useCamera } from "./camera";
import { Card, type CardNode } from "./Card";
import { close } from "./close";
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


export type StageProps = {
  slide: Slide;
  drawing: Sketch;
  frame: Frame;
  still: boolean;
  /** The card the reader picked, and a pick (none: the ground). */
  near?: string;
  onNear: (id?: string) => void;
};


export function Stage({ slide, drawing, frame, still, near, onNear }: StageProps) {
  // A laid-out drawing (`auto`) runs whichever way draws it larger on this stage: down on a phone
  // held up, else right
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const ways = useMemo(() => [false, true].map((up) => {
    const shared = place(drawing, undefined, up);
    return { shared, ...place(slide, shared, up) };
  }), [slide, drawing]);
  // A drawing given twice is drawn upright on a stage taller than it is wide
  const twice = slide.nodes.length > 0 && slide.nodes.every((n) => n.portrait?.at);
  const upright = twice ? height > width : scale(ways[1]!.boxes, width, height) > scale(ways[0]!.boxes, width, height) * BIAS;
  const { boxes: target, routes } = ways[upright ? 1 : 0]!;
  // Moves only once measured: the first size may turn the drawing, which is no move
  const sized = useRef(false);
  const { drawn, leaving } = useMorph(target, still || !sized.current ? 0 : MOVE);
  useEffect(() => { sized.current = width > 0; }, [width]);
  // The drawing left, while its nodes leave: its lines fade out with them
  const here = { slide, target, routes };
  const [trail, setTrail] = useState<{ now: typeof here; was?: typeof here }>({ now: here });
  if (trail.now.slide !== slide) setTrail({ now: here, was: trail.now });
  else if (trail.now.target !== target) setTrail({ ...trail, now: here });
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
      id, type: "card", position: { x: box.x, y: box.y }, className: id === near ? `${className} mm-near` : className,
      // A target only while it is drawn
      focusable: frame.shown.has(id) && shape(n) !== "point", ariaLabel: n.label, ariaRole: "button",
      width: box.w, height: box.h, handles: HANDLES,
      // A holder sits under the edges, so the lines between what it holds show
      ...(holders.has(id) && { zIndex: -1 }),
      data: {
        label: n.label, body: n.body, kind: n.kind, status: n.status, icon: icon(n), shape: shape(n), ink: ink(n), holder: holders.has(id),
        given: !!(n.w && n.h), end: !!n.end, down: direction(slide, upright) === "down", size: n.size, deck: n.deck, ...(n.holds && !holders.has(id) && { holds: within(n).map((k) => ({ name: k.name, ink: ink(k) })) }),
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
  // A head wears its line's colour: the accent when marked, else its own, else the line's
  // (a line being drawn in keeps its own under the lit one), softer once past
  const own = (e: Edge) => e.colour ? `c${e.colour}` : `h${e.hue}`;
  const now = (e: Edge) => !still && !!looks.get(e.id)?.now;
  const paint = (e: Edge) => frame.marked.has(e.id) && !now(e) ? "on" : ink(e) ? own(e) : state(e.id).includes("mm-past") ? "past" : "line";
  const end = (name: string, colour: string) => head(name) && `${ids}-${name}-${colour}`;
  const lit = (name: string) => head(name) && `url(#${ids}-${name}-on)`;
  const edges: LineEdge[] = slide.edges.map((e) => ({
    id: e.id, type: "line", source: e.from, target: e.to, label: e.label || undefined, className: state(e.id),
    markerStart: end(e.heads[0], paint(e)), markerEnd: end(e.heads[1], paint(e)),
    style: { strokeDasharray: dashes(e.dash), ...(ink(e) && { stroke: ink(e), strokeOpacity: 1 }) },
    data: {
      ...(drawn.has(e.from) && drawn.has(e.to) ? follow(routes.get(e.id)!, ends(e, target), ends(e, drawn)) : routes.get(e.id)!),
      now: now(e), flow: e.flow, litStart: lit(e.heads[0]), litEnd: lit(e.heads[1]),
    },
  }));
  if (leaving.size && trail.was) {
    const { was } = trail;
    const boxes = new Map([...drawn, ...leaving]);
    const kept = new Set(edges.map((e) => e.id));
    for (const e of was.slide.edges) if (!kept.has(e.id) && boxes.has(e.from) && boxes.has(e.to)) edges.push({
      id: e.id, type: "line", source: e.from, target: e.to, className: "mm-leaving",
      style: { strokeDasharray: dashes(e.dash), ...(ink(e) && { stroke: ink(e) }) },
      data: follow(was.routes.get(e.id)!, ends(e, was.target), ends(e, boxes)),
    });
  }

  // Each head the slide's edges draw, as a marker in each colour its edges need
  const colours: Record<string, string> = { line: "var(--mm-edge)", on: "var(--mm-accent)", past: "var(--mm-past)" };
  for (const e of slide.edges) if (ink(e)) colours[own(e)] = ink(e)!;
  const used = [...new Set(slide.edges.flatMap((e) => e.heads))].map(head).filter((h) => !!h);
  const markers = used.flatMap((h) => Object.entries(colours).map(([k, c]) => marker(`${ids}-${h.name}-${k}`, h, c))).join("");

  useCamera(target, close(slide, frame, target, width, height), still ? 0 : MOVE, near);
  const touch = useTouch(".react-flow__node");
  return (<div className={`mm-touch${near ? " mm-close" : ""}`} {...touch}>
    <svg className="mm-markers" aria-hidden><defs dangerouslySetInnerHTML={{ __html: markers }} /></svg>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} nodesDraggable={false} nodesConnectable={false}
      elementsSelectable={false} edgesFocusable={false} disableKeyboardA11y autoPanOnNodeFocus={false}
      onNodeClick={(e, n) => { if (e.detail < 2) onNear(n.id); }} onPaneClick={() => onNear()} panOnDrag={false} zoomOnScroll={false}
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
