/** How a plot's series and rows, or a figure's notes, look in a frame. Lighting one kind leaves the other
 *  as it was: a line marked dims the other lines, not the names under them. */
import type { Slide } from "../deck";
import type { Frame } from "../frame";
import type { Look } from "./draw";


export function looks(slide: Slide, frame: Frame): Map<string, Look> {
  const lit = new Set(slide.nodes.filter((n) => frame.lit.has(n.id)).map((n) => n.kind));
  return new Map(slide.nodes.map((n) => [n.id, {
    hidden: !frame.shown.has(n.id), marked: frame.marked.has(n.id), dim: lit.has(n.kind) && !frame.lit.has(n.id),
  }]));
}


/** The rows any of the slide's builds marks. */
export function marks(slide: Slide): string[] {
  const rows = new Set(slide.nodes.filter((n) => n.kind === "row").map((n) => n.id));
  return [...new Set(slide.builds.flatMap((b) => b.mark))].filter((id) => rows.has(id));
}
