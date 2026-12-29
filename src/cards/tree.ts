/** A slide of cards as a tree (docs/format.md, "Cards"): each card what it says and the cards it
 *  holds. Its nodes' `parent`s give the tree; the slide itself is the root, an entry without a name. */
import { ID_HUES } from "@mnd/glyphs";
import type { Status } from "@mnd/glyphs";
import type { Node, Slide } from "../deck";
import { VISUALS, type Visual } from "./arrange";
import { icon, ink } from "../glyphs";
import { markdown } from "../markdown";


/** A card: `said`, its text as HTML; `tally`, how much it holds, in words; `colour`, its identity;
 *  `icon`, its path; `facet`, whether it is one of the things its holder says, not a part of it. */
export type Entry = {
  id: string; title: string; said: string; tally: string; parent?: string; kids: string[]; colour?: string;
  icon?: string; kind?: string; status?: Status; tags?: { name: string; colour?: string }[]; facet?: boolean; plain?: boolean;
};
/** `visual`: how the slide's own cards are arranged, when not tiled. */
export type Tree = { root: string; entries: Map<string, Entry>; visual?: Visual };

/** The root's id: no card has an empty one. */
export const ROOT = "";



/** The tree of `slide`'s nodes, in their order. A card without a `colour` or `hue` takes the next identity
 *  among those beside it (every card, or only the top level's, by `hues`), else its holder's. */
export function tree(slide: Pick<Slide, "nodes" | "hues"> & { layout?: Slide["layout"] }): Tree {
  const kids = (id?: string) => slide.nodes.filter((n) => n.parent === id);
  const entries = new Map<string, Entry>();
  const turn = (i: number) => ink({ colour: i % ID_HUES.length + 1 });
  const add = (n: Node, parent: string, given?: string) => {
    const held = kids(n.id);
    const colour = ink(n) ?? given;
    entries.set(n.id, {
      id: n.id, title: n.label, said: figured(n.body && markdown(n.body)), parent, kids: held.map((k) => k.id), ...(colour && { colour }),
      ...(n.icon && { icon: icon(n) }), ...(n.kind && { kind: n.kind }), ...(n.status && { status: n.status }), ...(n.facet && { facet: true }), ...(n.plain && { plain: true }),
      ...(n.tags && { tags: n.tags.map((t) => ({ name: t.name, ...(ink(t) && { colour: ink(t) }) })) }),
      // What it says of itself is no card to count
      tally: n.plain ? "" : count(held.filter((k) => !k.facet).length),
    });
    held.forEach((k, i) => add(k, n.id, slide.hues === "card" ? turn(i) : colour));
  };
  const top = kids();
  entries.set(ROOT, { id: ROOT, title: "", said: "", tally: "", kids: top.map((n) => n.id) });
  top.forEach((n, i) => add(n, ROOT, slide.hues === "none" ? undefined : turn(i)));
  const visual = VISUALS.find((v) => v === slide.layout);
  if (visual === "numbers") measure(top.map((n) => entries.get(n.id)!));
  return { root: ROOT, entries, ...(visual && { visual }) };
}


const count = (n: number) => n ? `${n} card${n > 1 ? "s" : ""}` : "";


// A card that opens with a line all in bold opens with a figure: `**12,400**`
const FIGURE = /^<p><strong>([^<]*)<\/strong><\/p>/;

function figured(said: string): string {
  return said.replace(FIGURE, '<p class="mm-figure">$1</p>');
}


/** The figure a card's Markdown opens with, if it does. */
export function figure(body: string): string | undefined {
  return /^\s*\*\*([^*\n]*\d[^*\n]*)\*\*\s*(\n|$)/.exec(body)?.[1];
}


/** Under each figure, a bar for its share of the largest, where all of them are in one unit. */
function measure(cards: Entry[]) {
  const read = cards.map((c) => /^<p class="mm-figure">([^\d-]*)([\d,]*\.?\d+)\s*([^<]*)</.exec(c.said));
  if (cards.length < 2 || read.some((r) => !r || r[1] !== read[0]![1] || r[3] !== read[0]![3])) return;
  const values = read.map((r) => Number(r![2]!.replace(/,/g, "")));
  const most = Math.max(...values);
  if (most > 0) cards.forEach((c, i) => {
    c.said = c.said.replace("</p>", `</p><div class="mm-bar-of" style="--share:${(values[i]! / most).toFixed(3)}"></div>`);
  });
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
