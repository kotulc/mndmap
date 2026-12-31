/** Where a drawing is in MndFlow: the place its reader opens at to show the same cards in the same way, so that a slide or a
 *  figure can be left for the system it is a picture of. */
import { front, type System } from "../../vendor/mnd-cards";
import type { VisualOptions } from "./visual";

// The view that shows what a layout does; any other is of the cards side by side, as their relations are
const VIEWS: Record<string, string> = { flow: "flow", around: "connections", map: "pages" };


/** The place of a drawing of `system`, as the reader's address says it: `?view=flow#mndspace/`. Its ids are the cards' own. */
export function where(system: System, { layout = "grid", cards = [], inside, of }: VisualOptions): string {
  const view = VIEWS[layout] ?? "relations";
  const named = cards.flatMap((id) => system.cards.find((c) => c.id === id) ?? []);
  const all = front(system);
  // One card alone is picked where it stands
  if (named.length === 1 && layout !== "around") return `?in=${encodeURIComponent(named[0]!.parent ?? "")}#${encodeURIComponent(named[0]!.id)}`;
  // Cards of one holder are shown in it, and any others in the whole
  const holders = new Set(named.map((c) => c.parent));
  const at = of ?? (layout === "around" ? cards[0] : undefined) ?? inside ?? (holders.size === 1 ? [...holders][0] : undefined) ?? all;
  return `?view=${view}#${at ? `${encodeURIComponent(at)}/` : "*"}`;
}
