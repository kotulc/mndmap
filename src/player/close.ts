/** A given drawing on a narrow stage (a phone held up): drawn whole, its labels would be too small to
 *  read, so the camera goes to what each step is about; a pinch out shows the whole. */
import type { Slide } from "../deck";
import type { Frame } from "../frame";
import type { Box } from "../layout";
import { PADDING } from "./camera";


// The widest stage it is for, and the least a label is drawn at there, in pixels
const NARROW = 520;
const LEGIBLE = 12;
// A label's size: a node of a given size (a generated deck's), and any other (player.css)
const SMALL = 13;
const LABEL = 20;


/** The frame as the camera takes it: itself where all of its focus reads; else fitting what its build
 *  shows or marks, or, as the slide opens, its first nodes, as many as read together. */
export function close(slide: Slide, frame: Frame, boxes: Map<string, Box>, width: number, height: number): Frame {
  const given = slide.nodes.length > 0 && slide.nodes.every((n) => n.at);
  if (!given || !width || width > NARROW) return frame;
  const least = LEGIBLE / (slide.nodes.some((n) => n.w && n.h) ? SMALL : LABEL);
  const reads = (ids: string[]) => zoom(ids.map((id) => boxes.get(id)!), width, height) >= least;
  if (reads(frame.focus.filter((id) => boxes.has(id)))) return frame;

  const ids = slide.nodes.map((n) => n.id);
  const lit = ids.filter((id) => frame.lit.has(id));
  if (lit.length) return { ...frame, focus: lit, need: [] };
  // What holds others is seen by what it holds
  const holders = new Set(slide.nodes.map((n) => n.parent));
  const first: string[] = [];
  for (const id of ids.filter((i) => frame.focus.includes(i) && !holders.has(i))) if (reads([...first, id])) first.push(id);
  return first.length ? { ...frame, focus: first, need: [] } : frame;
}


/** The zoom the camera fits `boxes` at. */
function zoom(boxes: Box[], width: number, height: number): number {
  const w = Math.max(...boxes.map((b) => b.x + b.w)) - Math.min(...boxes.map((b) => b.x));
  const h = Math.max(...boxes.map((b) => b.y + b.h)) - Math.min(...boxes.map((b) => b.y));
  return Math.min(width / w, height / h) / (1 + PADDING);
}
