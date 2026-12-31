/** A slide of cards as a tree (docs/configure/format.md, "Cards"): each card what it says and the cards it
 *  holds. Its nodes' `parent`s give the tree; the slide itself is the root, an entry without a name. */
import { ID_HUES } from "@mnd/glyphs";
import type { Status } from "@mnd/glyphs";
import type { Node, Slide } from "../deck";
import { VISUALS, type Visual } from "./arrange";
import { icon, ink } from "../glyphs";
import { markdown, safe } from "../markdown";


/** A card: `said`, its text as HTML; `tally`, how much it holds, in words; `colour`, its identity;
 *  `icon`, its path; `facet`, whether it is one of the things its holder says, not a part of it; `unsaid`, a part its holder's face does not name. */
export type Entry = {
  id: string; title: string; said: string; tally: string; parent?: string; kids: string[]; colour?: string;
  /** The picture it opens with, and in a timeline its time. */
  picture?: { src: string; alt: string }; when?: string;
  icon?: string; kind?: string; status?: Status; tags?: { name: string; colour?: string }[]; facet?: boolean; unsaid?: boolean; plain?: boolean;
};
/** `visual`: how the slide's own cards are arranged, when not tiled; `rows`, in columns with their answers lined up. */
export type Tree = { root: string; entries: Map<string, Entry>; visual?: Visual; axes?: Slide["axes"]; rows?: true };

const ALIEN = "var(--mm-stroke, currentColor)";

/** The root's id: no card has an empty one. */
export const ROOT = "";



/** The tree of `slide`'s nodes, in their order. A card without a `colour` or `hue` takes the next identity
 *  among those beside it (every card, or only the top level's, by `hues`), else its holder's. */
export function tree(slide: Pick<Slide, "nodes" | "hues"> & { layout?: Slide["layout"]; axes?: Slide["axes"]; rows?: Slide["rows"] }): Tree {
  const kids = (id?: string) => slide.nodes.filter((n) => n.parent === id);
  const entries = new Map<string, Entry>();
  const turn = (i: number) => ink({ colour: i % ID_HUES.length + 1 });
  const add = (n: Node, parent: string, given?: string) => {
    const held = kids(n.id);
    // What is of no card here wears none's colour
    const colour = n.alien ? ALIEN : ink(n) ?? given;
    const shot = PICTURE.exec(n.body);
    const dated = slide.layout === "timeline" && !parent ? WHEN.exec(n.label) : null;
    const body = shot ? n.body.slice(shot[0].length) : n.body;
    entries.set(n.id, {
      id: n.id, title: dated ? dated[2]! : n.label, said: figured(body && markdown(body)), ...(dated && { when: dated[1]! }), ...(shot && safe(shot[2]!) && { picture: { src: shot[2]!, alt: shot[1]! } }), parent, kids: held.map((k) => k.id), ...(colour && { colour }),
      ...(n.icon && { icon: icon(n) }), ...(n.kind && { kind: n.kind }), ...(n.status && { status: n.status }), ...(n.facet && { facet: true }), ...(n.unsaid && { unsaid: true }), ...(n.plain && { plain: true }),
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
  return { root: ROOT, entries, ...(visual && { visual }), ...(visual === "matrix" && slide.axes && { axes: slide.axes }), ...((visual === "compare" || visual === "matrix" && slide.rows) && { rows: true as const }) };
}


// A card that opens with a picture alone on its line, and a name that opens with a time: `2024: First release`
const PICTURE = /^\s*!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)[ \t]*(?:\n|$)/;
export const WHEN = /^([^:]{1,24}):\s+(.+)$/;


const count = (n: number) => n ? `${n} card${n > 1 ? "s" : ""}` : "";


// A card that opens with a line all in bold opens with a figure: `**12,400**`
const FIGURE = /^<p><strong>([^<]*)<\/strong><\/p>/;

function figured(said: string): string {
  return said.replace(FIGURE, (_, told: string) => `<p class="mm-figure">${told.replace(/^([^\s\d]?[\d.,]*\d)\s+(\S.*)$/, "$1 <small>$2</small>")}</p>`);
}


/** The figure a card's Markdown opens with, if it does. */
export function figure(body: string): string | undefined {
  return /^\s*\*\*([^*\n]*\d[^*\n]*)\*\*\s*(\n|$)/.exec(body)?.[1];
}


/** Under each figure, a bar for its share of the largest, where all of them are in one unit. */
function measure(cards: Entry[]) {
  const read = cards.map((c) => /^<p class="mm-figure">([^\d-]*)([\d,]*\.?\d+)\s*(?:<small>)?([^<]*)</.exec(c.said));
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


/** The cards `entry` names when they aren't drawn in it: all that open; in rows, its answers too, but the blank. */
export const named = (of: Tree, entry: Entry): Entry[] => entry.kids.map((k) => of.entries.get(k)!)
  .filter((k) => !k.unsaid && (!k.facet || !!of.rows && (!!k.said || !!k.kids.length || entry.parent !== of.root)));


/** A card's words, without their markup. */
export function words({ said }: Entry): string {
  return said.replace(/<\/(p|li|h\d|td|th|tr|pre)>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
