/** The camera of a React Flow stage playing a deck: eased to each frame's focus, held while what a
 *  build needs is in view. Called inside the stage's React Flow provider. */
import { getViewportForBounds, useReactFlow, useStore } from "@xyflow/react";
import { useEffect, useRef } from "react";
import type { Frame } from "../frame";
import type { Box } from "../layout";


// The room kept round what it fits, and the most it zooms in, so a small focus never fills the
// stage with one card
export const PADDING = 0.18;
const ZOOM = 1.5;
// The most it zooms in on one card the reader picks
const NEAR = 2.5;


/** Ease the camera to fit the frame's focus, at its place in `target`, when either changes or the
 *  stage resizes; hold it instead, within one drawing on a stage of one size, while every node the
 *  frame needs is already in view. `near`, an item the reader picked, is fitted instead while given,
 *  and the frame again once it is not. */
export function useCamera(target: Map<string, Box>, { focus, need }: Frame, ms: number, near?: string) {
  const { getViewport, setViewport } = useReactFlow();
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  // A viewport set before the stage's own zoom exists is lost
  const ready = useStore((s) => !!s.panZoom);
  const key = `${focus.join(" ")}|${need.join(" ")}|${near ?? ""}`;
  const was = useRef(near);
  const last = useRef(target);
  const fitted = useRef(false);
  const sized = useRef("");
  useEffect(() => {
    if (!ready) return;
    // Only within one drawing on a stage of one size: a new drawing, or a resized stage (a caption
    // growing a line), is always fitted
    const size = `${width}x${height}`;
    const same = last.current === target && sized.current === size && was.current === near;
    was.current = near;
    last.current = target;
    sized.current = size;
    const boxes = (ids: string[]) => ids.map((id) => target.get(id)).filter((b): b is Box => !!b);
    const fit = boxes(near ? [near] : focus);
    if (!fit.length || !width || !height) return;
    const { x: vx, y: vy, zoom } = getViewport();
    const seen = (b: Box) => b.x * zoom + vx >= 0 && b.y * zoom + vy >= 0
      && (b.x + b.w) * zoom + vx <= width && (b.y + b.h) * zoom + vy <= height;
    const held = boxes(need);
    if (same && !near && held.length && held.every(seen)) return;
    const x = Math.min(...fit.map((b) => b.x));
    const y = Math.min(...fit.map((b) => b.y));
    const bounds = { x, y, width: Math.max(...fit.map((b) => b.x + b.w)) - x, height: Math.max(...fit.map((b) => b.y + b.h)) - y };
    const view = inside(getViewportForBounds(bounds, width, height, 0.1, near ? NEAR : ZOOM, PADDING), [...target.values()], width, height);
    // The first fit is at once: the stage opens (or zooms in) already framed
    setViewport(view, { duration: fitted.current ? ms : 0 });
    fitted.current = true;
    // `focus`, `need` and `near` are compared by their ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, key, width, height, ms, ready, setViewport, getViewport]);
}


/** A view moved along each axis: the whole drawing centred where it fits the stage, else no room
 *  shown past its edge. What it fitted stays in view, since that lies inside the drawing. */
function inside(view: { x: number; y: number; zoom: number }, all: Box[], width: number, height: number) {
  const { zoom } = view;
  const pad = 20 * zoom;
  const along = (at: number, low: number, high: number, room: number) => {
    // The drawing's edges on screen, at this zoom, with a little ground round it
    const [start, end] = [low * zoom - pad, high * zoom + pad];
    return end - start <= room ? (room - start - end) / 2 : Math.min(-start, Math.max(room - end, at));
  };
  if (!all.length) return view;
  return {
    zoom,
    x: along(view.x, Math.min(...all.map((b) => b.x)), Math.max(...all.map((b) => b.x + b.w)), width),
    y: along(view.y, Math.min(...all.map((b) => b.y)), Math.max(...all.map((b) => b.y + b.h)), height),
  };
}
