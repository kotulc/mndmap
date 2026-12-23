/** An edge as the stage draws it: a smooth line along its route, its label where the route keeps
 *  room for it. While its ends move, the route bends with them. */
import { BaseEdge, EdgeText, type Edge, type EdgeProps } from "@xyflow/react";
import { curveBasis, curveLinear, line } from "d3-shape";
import { useEffect, useRef } from "react";
import { centre, type Box, type Point, type Route } from "../layout";


/** `now`: lit by the build playing, so drawn in over itself, to its heads in the lit colour
 *  (`litStart`, `litEnd`: markers); `flow`: a datum travels it then. */
export type LineEdge = Edge<Route & { now?: boolean; flow?: boolean; litStart?: string; litEnd?: string }, "line">;

// How long a lit line takes to draw in, and its datum to travel it, in seconds
const DRAW = 1;

// A laid-out route is smoothed; a given one is drawn as written
const smooth = line<Point>().x((p) => p.x).y((p) => p.y).curve(curveBasis);
const exact = line<Point>().x((p) => p.x).y((p) => p.y).curve(curveLinear);


export function Line({ id, data, label, style, markerStart, markerEnd }: EdgeProps<LineEdge>) {
  const { points, label: at, given, now, flow, litStart, litEnd } = data!;
  const path = (given ? exact : smooth)(points) ?? "";
  return (<>
    <BaseEdge id={id} path={path} style={style} markerStart={markerStart} markerEnd={markerEnd} />
    {now && <LitLine path={path} flow={flow} markerStart={litStart} markerEnd={litEnd} />}
    {label && <EdgeText x={at.x} y={at.y} label={label} />}
  </>);
}


/** A line lit by the build playing, for any host's edge: drawn in over itself, a datum travelling
 *  it once when it is a dataflow (`flow`), and its heads filled as it reaches them (`markerStart`,
 *  `markerEnd`: the edge's markers in the lit colour, as `url(#id)`). Mount it when the line is lit
 *  (`Light.now`). */
export function LitLine({ path, flow, markerStart, markerEnd }: { path: string; flow?: boolean; markerStart?: string; markerEnd?: string }) {
  return (<>
    <path className="mm-now" d={path} pathLength={1} />
    {markerStart && <path className="mm-now-head" d={path} markerStart={markerStart} />}
    {markerEnd && <path className="mm-now-head mm-now-end" d={path} markerEnd={markerEnd} />}
    {flow && <Datum path={path} />}
  </>);
}


/** A datum travelling its line once, from the moment it is lit. */
function Datum({ path }: { path: string }) {
  const motion = useRef<SVGAnimateMotionElement>(null);
  useEffect(() => { motion.current?.beginElement(); }, []);
  return (
    <circle className="mm-datum" r={5}>
      <animateMotion ref={motion} dur={`${DRAW}s`} path={path} begin="indefinite" fill="freeze" />
    </circle>
  );
}


/** `route`, laid out between boxes `from` and `to`, carried to their boxes now: each point keeps its
 *  share of the way between the two centres and its distance off that line. */
export function follow(route: Route, from: [Box, Box], to: [Box, Box]): Route {
  const a = centre(from[0]);
  const c = centre(to[0]);
  const was = frame(a, centre(from[1]));
  const now = frame(c, centre(to[1]));
  const move = (p: Point): Point => {
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    const along = was.len ? (dx * was.ux + dy * was.uy) / was.len : 0;
    const off = dy * was.ux - dx * was.uy;
    return { x: c.x + along * now.len * now.ux - off * now.uy, y: c.y + along * now.len * now.uy + off * now.ux };
  };
  return { ...route, points: route.points.map(move), label: move(route.label) };
}


/** The direction (a unit vector) and length from `a` to `b`; along x when they meet. */
function frame(a: Point, b: Point) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return len ? { ux: (b.x - a.x) / len, uy: (b.y - a.y) / len, len } : { ux: 1, uy: 0, len: 0 };
}
