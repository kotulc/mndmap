/** Which visuals suit a slide's cards, and why the others do not: what an editor offers first. */
import type { Slide } from "../deck";
import { figure } from "./tree";

/** A choice of visual: `why`, what it is for; `not`, why these cards cannot be shown so. */
export type Choice = { layout: string; why: string; not?: string; best?: boolean };


/** Every visual for the cards of `slide`; `filed`, whether they come from files, and so have links; `system`, whether
 *  they are system cards. */
export function suited(slide: Pick<Slide, "nodes">, filed: boolean, links: number, system = false): Choice[] {
  const top = slide.nodes.filter((n) => !n.parent);
  const held = top.map((n) => slide.nodes.filter((k) => k.parent === n.id).map((k) => k.label));
  const n = top.length;
  const shared = held[0]?.length && held.every((h) => h.join("|") === held[0]!.join("|"));
  const figures = n > 0 && top.every((c) => figure(c.body) !== undefined);
  const best = figures ? "numbers" : shared && n < 5 ? "compare" : links >= n - 1 && n > 2 ? "links" : "grid";
  const all: Choice[] = [
    { layout: "grid", why: "Things of equal rank" },
    { layout: "steps", why: "Things in an order" },
    { layout: "compare", why: "The same questions asked of each", ...(n > 5 ? { not: "More than five cards are too narrow side by side" } : n < 2 ? { not: "Needs two cards" } : {}) },
    { layout: "layers", why: "Things that rest on each other", ...(n > 6 && { not: "More than six bands are too thin to read" }) },
    { layout: "numbers", why: "A figure each", ...(!figures && { not: "Each card has to open with a bold figure, such as **42**" }) },
    { layout: "links", why: "How they connect", ...(!filed ? { not: "Needs cards kept in files, with links between them" } : !links ? { not: "These cards do not link to each other" } : {}) },
    ...(system ? [
      { layout: "flow", why: "What goes in, what each passes on and what comes out" },
      { layout: "profile", why: "One card, what goes in and what comes out", ...(n !== 1 && { not: "Shows one card" }) },
      { layout: "board", why: "A column for each status, type or tag" },
    ] : []),
    { layout: "cards", why: "Everything at once, sized by how much it says" },
  ];
  return all.map((c) => c.layout === best && !c.not ? { ...c, best: true } : c);
}
