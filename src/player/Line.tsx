/** An edge as the stage draws it: a line along its route, its label where the route keeps
 *  room for it. While its ends move, the route bends with them. */
import { BaseEdge, EdgeText, type Edge, type EdgeProps } from "@xyflow/react";
import { useEffect, useRef } from "react";
import { centre, path as through, type Box, type Point, type Route } from "../layout";


/** `now`: lit by the build playing, so drawn in over itself, to its heads in the lit colour
 *  (`litStart`, `litEnd`: markers); `flow`: a datum travels it then. */
export type LineEdge = Edge<Route & { now?: boolean; flow?: boolean; litStart?: string; litEnd?: string }, "line">;

// How long a lit line takes to draw in, and its datum to travel it, in seconds
const DRAW = 1;


export function Line({ id, data, label, style, markerStart, markerEnd }: EdgeProps<LineEdge>) {
  const { points, label: at, now, flow, litStart, litEnd } = data!;
  const path = through(points);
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


/** `route`, laid out between boxes `from` and `to`, carried to their boxes now. Each axis moves on its own, by how far
 *  along it a point is from one box to the other, so a squared line stays square on the way. */
export function follow(route: Route, from: [Box, Box], to: [Box, Box]): Route {
  const [a, b, c, d] = [centre(from[0]), centre(from[1]), centre(to[0]), centre(to[1])];
  const moved = (at: "x" | "y", p: number) => {
    const t = b[at] === a[at] ? .5 : Math.max(0, Math.min(1, (p - a[at]) / (b[at] - a[at])));
    return p + (c[at] - a[at]) * (1 - t) + (d[at] - b[at]) * t;
  };
  const move = (p: Point): Point => ({ x: moved("x", p.x), y: moved("y", p.y) });
  return { ...route, points: route.points.map(move), label: move(route.label) };
}
