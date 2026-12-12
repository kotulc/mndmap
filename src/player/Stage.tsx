/** A slide drawn on React Flow at one frame: its nodes moved into place from the last slide, items
 *  not yet built hidden, marks ringed, edges along their routes, and the camera eased to the frame's
 *  focus. The reader only watches: nothing is dragged or picked; a pinch or a double tap zooms in
 *  (a drawing given wide stays readable on a phone), and the next step frames it again. */
import { getViewportForBounds, Position, ReactFlow, useReactFlow, useStore, type NodeHandle } from "@xyflow/react";
import { useEffect, useId, useMemo, useRef } from "react";
import type { Edge, Node as Item, Sketch, Slide } from "../deck";
import type { Frame } from "../frame";
import { dashes, head, icon, marker, shape, tint } from "../glyphs";
import { depthwise, direction, place, type Box } from "../layout";
import { Card, type CardNode } from "./Card";
import { follow, Line, type LineEdge } from "./Line";
import { useMorph } from "./motion";


// How long a slide's move and the camera's take, and the room kept round what it fits
const MOVE = 900;
const PADDING = 0.18;
// How much larger a drawing must draw down than right before it turns
const BIAS = 1.1;
// The most the camera zooms in, so a small focus never fills the stage with one card
const ZOOM = 1.5;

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

  // Each item's state: hidden until built, marked, and while a build lights anything, the rest dimmed
  // (what earlier builds lit kept softly); an edge is lit with both its ends
  const has = (set: Set<string>, id: string, e?: Edge) => set.has(id) || (!!e && set.has(e.from) && set.has(e.to));
  // What holds a lit item is its frame, kept lit too
  const framing = new Set<string>();
  for (const id of frame.lit) {
    for (let up = items.current.get(id)?.parent; up && !framing.has(up); up = items.current.get(up)?.parent) framing.add(up);
  }
  const light = (id: string, e?: Edge) => !frame.lit.size || has(frame.lit, id, e) || framing.has(id) ? ""
    : has(frame.past, id, e) ? "mm-past" : "mm-unlit";
  const state = (id: string, e?: Edge) => [frame.shown.has(id) ? "" : "mm-hidden", frame.marked.has(id) ? "mm-marked" : "",
    light(id, e)].join(" ");
  const card = (id: string, box: Box, className: string): CardNode => {
    const n = items.current.get(id)!;
    return {
      id, type: "card", position: { x: box.x, y: box.y }, className, width: box.w, height: box.h, handles: HANDLES,
      // A holder sits under the edges, so the lines between what it holds show
      ...(holders.has(id) && { zIndex: -1 }),
      data: {
        label: n.label, body: n.body, kind: n.kind, icon: icon(n), shape: shape(n), hue: n.hue, holder: holders.has(id),
        given: !!(n.w && n.h), down: direction(slide, upright) === "down", size: n.size, well: n.well,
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
    id: e.id, type: "line", source: e.from, target: e.to, label: e.label || undefined, className: state(e.id, e),
    markerStart: end(e, e.heads[0]), markerEnd: end(e, e.heads[1]),
    style: { strokeDasharray: dashes(e.dash), ...(e.hue !== undefined && { stroke: tint(e.hue).stroke, strokeOpacity: 1 }) },
    data: {
      ...(drawn.has(e.from) && drawn.has(e.to) ? follow(routes.get(e.id)!, ends(e, target), ends(e, drawn)) : routes.get(e.id)!),
      now: !still && frame.shown.has(e.id) && has(frame.lit, e.id, e), flow: e.flow,
    },
  }));

  // Each head the slide's edges draw, as a marker in each colour its edges need
  const colours: Record<string, string> = { line: "var(--mm-line)", on: "var(--mm-accent)" };
  for (const e of slide.edges) if (e.hue !== undefined) colours[`h${e.hue}`] = tint(e.hue).stroke;
  const used = [...new Set(slide.edges.flatMap((e) => e.heads))].map(head).filter((h) => !!h);
  const markers = used.flatMap((h) => Object.entries(colours).map(([k, c]) => marker(`${ids}-${h.name}-${k}`, h, c))).join("");

  useCamera(target, frame, still ? 0 : MOVE);
  return (<>
    <svg className="mm-markers" aria-hidden><defs dangerouslySetInnerHTML={{ __html: markers }} /></svg>
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} nodesDraggable={false} nodesConnectable={false}
      elementsSelectable={false} nodesFocusable={false} edgesFocusable={false} panOnDrag={false} zoomOnScroll={false}
      zoomOnPinch zoomOnDoubleClick
      preventScrolling={false} minZoom={0.1} proOptions={PRO} />
  </>);
}


/** The scale `boxes` fit a `width` by `height` stage at; 0 before the stage is measured. */
function scale(boxes: Map<string, Box>, width: number, height: number): number {
  const all = [...boxes.values()];
  if (!all.length || !width || !height) return 0;
  const w = Math.max(...all.map((b) => b.x + b.w)) - Math.min(...all.map((b) => b.x));
  const h = Math.max(...all.map((b) => b.y + b.h)) - Math.min(...all.map((b) => b.y));
  return Math.min(width / w, height / h);
}


/** Ease the camera to fit the frame's focus, at its place in `target`, when either changes or the
 *  stage resizes; hold it instead, within one drawing on a stage of one size, while every node the
 *  frame needs is already in view. */
function useCamera(target: Map<string, Box>, { focus, need }: Frame, ms: number) {
  const { getViewport, setViewport } = useReactFlow();
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const key = `${focus.join(" ")}|${need.join(" ")}`;
  const last = useRef(target);
  const fitted = useRef(false);
  const sized = useRef("");
  useEffect(() => {
    // Only within one drawing on a stage of one size: a new drawing, or a resized stage (a caption
    // growing a line), is always fitted
    const size = `${width}x${height}`;
    const same = last.current === target && sized.current === size;
    last.current = target;
    sized.current = size;
    const boxes = (ids: string[]) => ids.map((id) => target.get(id)).filter((b): b is Box => !!b);
    const fit = boxes(focus);
    if (!fit.length || !width || !height) return;
    const { x: vx, y: vy, zoom } = getViewport();
    const seen = (b: Box) => b.x * zoom + vx >= 0 && b.y * zoom + vy >= 0
      && (b.x + b.w) * zoom + vx <= width && (b.y + b.h) * zoom + vy <= height;
    const held = boxes(need);
    if (same && held.length && held.every(seen)) return;
    const x = Math.min(...fit.map((b) => b.x));
    const y = Math.min(...fit.map((b) => b.y));
    const bounds = { x, y, width: Math.max(...fit.map((b) => b.x + b.w)) - x, height: Math.max(...fit.map((b) => b.y + b.h)) - y };
    // The first fit is at once: the stage opens (or zooms in) already framed
    setViewport(getViewportForBounds(bounds, width, height, 0.1, ZOOM, PADDING), { duration: fitted.current ? ms : 0 });
    fitted.current = true;
    // `focus` and `need` are compared by their ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, key, width, height, ms, setViewport, getViewport]);
}
