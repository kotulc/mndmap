/** How each item looks in a frame, as class names any React Flow host can put on its own nodes
 *  and edges (styled by mndmap/style.css under `.mm-player` or `.mm-motion`):
 *  - `mm-hidden`: not built yet; `mm-marked`: ringed by this build;
 *  - while a build lights anything: `mm-unlit` for the rest, `mm-past` for what earlier builds lit;
 *    an edge is lit with both its ends, and what holds a lit item stays lit (its frame);
 *  - `mm-in-shift`, `mm-in-zoom`, `mm-in-none`: how a built item comes in, where not by fading.
 *  `now` says whether an edge is lit by this build, so its line draws in (`LitLine`). */
import type { Frame } from "./frame";


/** An item as the lights need it: a node (its holder) or an edge (its ends). */
export type Lit = { id: string; parent?: string; from?: string; to?: string };
export type Light = { className: string; now: boolean };


/** Each item's look in `frame`, by id. */
export function lights(frame: Frame, items: Lit[]): Map<string, Light> {
  const parents = new Map(items.map((i) => [i.id, i.parent]));
  const framing = new Set<string>();
  for (const id of frame.lit) {
    for (let up = parents.get(id); up && !framing.has(up); up = parents.get(up)) framing.add(up);
  }
  const has = (set: Set<string>, i: Lit) => set.has(i.id) || (!!i.from && set.has(i.from) && set.has(i.to!));
  return new Map(items.map((i) => {
    const lit = has(frame.lit, i);
    const tone = !frame.lit.size || lit || framing.has(i.id) ? "" : has(frame.past, i) ? "mm-past" : "mm-unlit";
    const enter = frame.enter.get(i.id);
    const className = [frame.shown.has(i.id) ? "" : "mm-hidden", frame.marked.has(i.id) ? "mm-marked" : "", tone, enter && `mm-in-${enter}`]
      .filter(Boolean).join(" ");
    return [i.id, { className, now: !!i.from && lit && frame.shown.has(i.id) }];
  }));
}
