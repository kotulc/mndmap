/** A slide of cards as a tree (docs/format.md, "Cards"): each card what it says and the cards it
 *  holds. Its nodes' `parent`s give the tree; the slide itself is the root, an entry without a name. */
import type { Node, Slide } from "../deck";
import { markdown } from "../markdown";


/** A card: `said`, its text as HTML; `tally`, how much it holds, in words; `colour`, its identity. */
export type Entry = {
  id: string; title: string; said: string; tally: string; parent?: string; kids: string[]; colour?: string;
};
export type Tree = { root: string; entries: Map<string, Entry> };

/** The root's id: no card has an empty one. */
export const ROOT = "";

// The identity hues given to top-level cards in turn (the suite's, else the same without its theme)
const HUES = [210, 25, 290, 100, 165, 340, 250, 60];


/** The tree of `slide`'s nodes, in their order. A card without a `hue` takes the next identity
 *  among those beside it (every card, or only the top level's, by `hues`), else its holder's. */
export function tree(slide: Pick<Slide, "nodes" | "hues">): Tree {
  const kids = (id?: string) => slide.nodes.filter((n) => n.parent === id);
  const entries = new Map<string, Entry>();
  const turn = (i: number) => `var(--mnd-id-${i % HUES.length + 1}, oklch(.62 .14 ${HUES[i % HUES.length]}))`;
  const add = (n: Node, parent: string, given?: string) => {
    const held = kids(n.id);
    const colour = n.hue === undefined ? given : `oklch(.62 .12 ${n.hue})`;
    entries.set(n.id, {
      id: n.id, title: n.label, said: n.body && markdown(n.body), parent, kids: held.map((k) => k.id), ...(colour && { colour }),
      tally: held.length ? `${held.length} card${held.length > 1 ? "s" : ""}` : "",
    });
    held.forEach((k, i) => add(k, n.id, slide.hues === "card" ? turn(i) : colour));
  };
  const top = kids();
  entries.set(ROOT, { id: ROOT, title: "", said: "", tally: "", kids: top.map((n) => n.id) });
  top.forEach((n, i) => add(n, ROOT, slide.hues === "none" ? undefined : turn(i)));
  return { root: ROOT, entries };
}


/** The card open at a step: the one its build focuses, else the one holding all the build shows and
 *  marks, else the slide's focus; the root when there is none. */
export function opened(of: Tree, slide: Pick<Slide, "builds" | "focus">, step: number): string {
  const build = step ? slide.builds[step - 1] : undefined;
  const did = build ? [...build.show, ...build.mark] : [];
  const focus = build?.focus.length ? build.focus : did.length ? [] : slide.focus;
  if (focus.length === 1) return focus[0]!;
  const lines = (focus.length ? focus : did).map((id) => line(of, of.entries.get(id)?.parent ?? of.root));
  return lines[0]?.find((id) => lines.every((l) => l.includes(id))) ?? of.root;
}


/** `id` and every card holding it, from it up to the root. */
export function line(of: Tree, id: string): string[] {
  const out: string[] = [];
  for (let at: string | undefined = id; at !== undefined; at = of.entries.get(at)?.parent) out.push(at);
  return out;
}


/** A card's words, without their markup. */
export function words({ said }: Entry): string {
  return said.replace(/<\/(p|li|h\d|td|th|tr|pre)>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
