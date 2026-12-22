/** Where a deck is, and what it shows there. A place is a slide and a step: step 0 is the slide as
 *  it opens, step n its nth build. Items a build reveals are hidden until that build. */
import type { Build } from "./deck";


export type Place = { slide: number; step: number };
/** What a frame shows and marks; the camera fits `focus`, but holds while `need`, when any, is in view.
 *  `lit`: what this build shows or marks (the rest dims while any is lit); `past`: what the slide's
 *  earlier builds did; `enter`: how each item a build shows comes in, where not by fading. */
export type Frame = {
  shown: Set<string>; marked: Set<string>; lit: Set<string>; past: Set<string>; focus: string[]; need: string[]; text: string;
  enter: Map<string, string>;
};


/** What `frame` reads of a slide: its items' ids (an edge's ends), builds, line and focus; a deck's
 *  `Slide`, or a host's own (mndflow's stops). */
export type Steps = {
  nodes: { id: string }[]; edges: { id: string; from: string; to: string }[]; builds: Build[]; text: string; focus?: string[];
};


/** What `slide` shows at `step`: every item but those revealed later, the step's marks and focus. A
 *  build naming no focus fits the slide's (else every shown node) but needs only the nodes it shows
 *  or marks (an edge, its ends) kept in view. */
export function frame(slide: Steps, step: number): Frame {
  const later = new Set(slide.builds.slice(step).flatMap((b) => b.show));
  const shown = new Set(slide.nodes.map((n) => n.id).filter((id) => !later.has(id)));
  // An edge shows once it and both its ends do
  for (const e of slide.edges) if (!later.has(e.id) && shown.has(e.from) && shown.has(e.to)) shown.add(e.id);
  const build = step ? slide.builds[step - 1] : undefined;
  const focus = build?.focus.length ? build.focus
    : slide.focus?.length ? slide.focus : slide.nodes.map((n) => n.id).filter((id) => shown.has(id));
  const touched = build && !build.focus.length ? [...build.show, ...build.mark] : [];
  const need = slide.nodes.map((n) => n.id).filter((id) => touched.includes(id))
    .concat(slide.edges.filter((e) => touched.includes(e.id)).flatMap((e) => [e.from, e.to]));
  // What a build did: what it shows or marks, and the ends of the edges among them
  const did = (b: Build) => {
    const ids = [...b.show, ...b.mark];
    return ids.concat(slide.edges.filter((e) => ids.includes(e.id)).flatMap((e) => [e.from, e.to]));
  };
  const lit = new Set(build ? did(build) : []);
  const past = new Set(slide.builds.slice(0, Math.max(0, step - 1)).flatMap(did));
  const enter = new Map(slide.builds.flatMap((b) => b.transition === "shift" || b.transition === "zoom" || b.transition === "none"
    ? b.show.map((id) => [id, b.transition!] as [string, string]) : []));
  return { shown, marked: new Set(build?.mark), lit, past, focus, need, text: build?.text || (step ? "" : slide.text), enter };
}


/** The place `by` steps on from `at` (1 or -1), through builds and over slides; `at` at either end. */
export function step(deck: { slides: { builds: unknown[] }[] }, at: Place, by: 1 | -1): Place {
  const builds = (s: number) => deck.slides[s]!.builds.length;
  if (by > 0) {
    if (at.step < builds(at.slide)) return { slide: at.slide, step: at.step + 1 };
    return at.slide + 1 < deck.slides.length ? { slide: at.slide + 1, step: 0 } : at;
  }
  if (at.step > 0) return { slide: at.slide, step: at.step - 1 };
  return at.slide > 0 ? { slide: at.slide - 1, step: builds(at.slide - 1) } : at;
}
