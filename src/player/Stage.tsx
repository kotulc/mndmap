/** A slide drawn on React Flow at one frame: its nodes moved into place from the last slide, items
 *  not yet built hidden, marks ringed, edges along their routes, and the camera eased to the frame's
 *  focus. The reader only
 *  watches: nothing is dragged, panned or picked. */
import { getViewportForBounds, MarkerType, Position, ReactFlow, useReactFlow, useStore, type NodeHandle } from "@xyflow/react";
import { useEffect, useMemo, useRef } from "react";
import type { Edge, Node as Item, Slide } from "../deck";
import type { Frame } from "../frame";
import { place, type Box } from "../layout";
import { Card, type CardNode } from "./Card";
import { follow, Line, type LineEdge } from "./Line";
import { useMorph } from "./motion";


// How long a slide's move and the camera's take, and the room kept round what it fits
const MOVE = 900;
const PADDING = 0.18;

const NODES = { card: Card };
const EDGES = { line: Line };
// A node's size and handles given, not measured: a node remade each frame of a move keeps its edges
const HANDLES = [
  { type: "source", position: Position.Right, x: 0, y: 0 },
  { type: "target", position: Position.Left, x: 0, y: 0 },
] satisfies NodeHandle[];
const ARROW ={ type: MarkerType.ArrowClosed, color: "var(--mm-line)", width: 16, height: 16 };


export function Stage({ slide, frame, still }: { slide: Slide; frame: Frame; still: boolean }) {
  const { boxes: target, routes } = useMemo(() => place(slide), [slide]);
  const { drawn, leaving } = useMorph(target, still ? 0 : MOVE);
  const items = useRef(new Map<string, Item>());
  for (const n of slide.nodes) items.current.set(n.id, n);

  // Nodes: those of the slide, then those leaving it, each wearing its state
  const state = (id: string) => [frame.shown.has(id) ? "" : "mm-hidden", frame.marked.has(id) ? "mm-marked" : ""].join(" ");
  const card = (id: string, box: Box, className: string): CardNode => {
    const { label, kind } = items.current.get(id)!;
    return {
      id, type: "card", position: { x: box.x, y: box.y }, className,
      width: box.w, height: box.h, handles: HANDLES, data: { label, kind, down: slide.layout === "down" },
    };
  };
  const nodes = [...[...drawn].map(([id, box]) => card(id, box, state(id))),
    ...[...leaving].map(([id, box]) => card(id, box, "mm-leaving"))];
  // Edges: each along its route, bent to where its ends are drawn now
  const ends = (e: Edge, boxes: Map<string, Box>): [Box, Box] => [boxes.get(e.from)!, boxes.get(e.to)!];
  const edges: LineEdge[] = slide.edges.map((e) => ({
    id: e.id, type: "line", source: e.from, target: e.to, label: e.label || undefined, className: state(e.id), markerEnd: ARROW,
    data: drawn.has(e.from) && drawn.has(e.to) ? follow(routes.get(e.id)!, ends(e, target), ends(e, drawn)) : routes.get(e.id)!,
  }));

  useCamera(target, frame.focus, still ? 0 : MOVE);
  return (
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODES} edgeTypes={EDGES} nodesDraggable={false} nodesConnectable={false}
      elementsSelectable={false} panOnDrag={false} zoomOnScroll={false} zoomOnPinch={false} zoomOnDoubleClick={false}
      preventScrolling={false} minZoom={0.1} />
  );
}


/** Ease the camera to fit `focus`, at its place in `target`, whenever either changes or the stage resizes. */
function useCamera(target: Map<string, Box>, focus: string[], ms: number) {
  const { setViewport } = useReactFlow();
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const key = focus.join(" ");
  useEffect(() => {
    const boxes = focus.map((id) => target.get(id)).filter((b): b is Box => !!b);
    if (!boxes.length || !width || !height) return;
    const x = Math.min(...boxes.map((b) => b.x));
    const y = Math.min(...boxes.map((b) => b.y));
    const bounds = { x, y, width: Math.max(...boxes.map((b) => b.x + b.w)) - x, height: Math.max(...boxes.map((b) => b.y + b.h)) - y };
    setViewport(getViewportForBounds(bounds, width, height, 0.1, 1.6, PADDING), { duration: ms });
    // `focus` is compared by its ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, key, width, height, ms, setViewport]);
}
