/** One visual of a system's cards, as a deck of one slide: what a page shows as a still, and opens in the
 *  player (`cards` blocks, in mndsite). */
import { front, layer, type System } from "../../vendor/mnd-cards";
import { DeckError, type Deck } from "../deck";
import { readPage } from "../page";
import type { Found } from "./files";
import { card_of, named_in } from "./system";


/** `cards`: their names in order; every top card when not given. `by`: a board's columns; `rows`, `columns`: a matrix's. `inside`: the card a
 *  `flow` or a `map` is of; when not given, the one that holds all the rest. `of`: the card to draw what is `around`. */
export type VisualOptions = { layout?: string; cards?: string[]; by?: string; rows?: string | string[]; columns?: string; inside?: string; of?: string; title?: string; text?: string };


/** The slide showing `cards` of `system` as `layout`; throws a DeckError naming what is wrong. */
export function visual(system: System, { layout = "grid", cards, by, rows, columns, inside, of, title, text = "" }: VisualOptions = {}): Deck {
  const page = (block: object, found: Found) => {
    found.system = system;
    const name = (title ?? system.title).replace(/\s+/g, " ");
    return readPage(`---\ntitle: ${JSON.stringify(name)}\n---\n## ${name}\n\n${text.replace(/\s+/g, " ")}\n\n\`\`\`mndmap\n${JSON.stringify(block)}\n\`\`\`\n`, found);
  };
  if (layout === "around") return page({ layout, of: of ?? cards?.[0] ?? inside }, new Map());
  if (layout === "map") { const all = inside ?? front(system); return page({ layout, ...(all && { inside: all }) }, new Map()); }
  if (layout === "flow") return page({ layout, ...(inside && { inside }) }, new Map());
  // Where one card holds all the rest, they are what there is to show
  const names = cards ?? layer(system, front(system), { near: layout === "links" }).cards.filter((c) => layout === "links" || !c.outside).map((c) => c.id);
  if (!names.length) throw new DeckError(["there are no cards to show"]);
  const found: Found = new Map(names.map((n) => { const c = named_in(system, n); return [n, c ? card_of(system, c) : null]; }));
  return page({ layout, cards: names, ...(by && { by }), ...(rows && { rows }), ...(columns && { columns }) }, found);
}
