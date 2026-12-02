/** A deck of cards laid out as nested blocks: a card with parts is a box holding them in a grid,
 *  a card without is a block of fixed size. Laid out once, so the camera moves over one drawing.
 *  Shared by the build (the poster, a static picture of the deck) and the deck's page script. */

import { esc, fit } from "./text.js";
import { HUES } from "./theme.js";


/** One card: what it is called, its one-line meaning and its detail (both HTML), what its block
 *  says closed (escaped text), where it sits, its parts, and the cards it links to. */
export type Card = {
  id: string; title: string; summary: string; body: string; face: string; depth: number;
  parent: string | null; kids: string[]; to: { id: string; label: string }[];
  hue: number; head?: Head;
};

/** What a page's header says under its title: its labels (by frontmatter key), its date
 *  (`YYYY-MM-DD`) and the minutes it takes to read. */
export type Head = { labels: Label[]; date?: string; minutes?: number };
export type Label = { key: string; term: string };

/** A deck: its cards by id, the root, and reading order. A site deck also carries each page's
 *  href by url, its cards' ids being the pages' urls and anchors. */
export type Deck = {
  title: string; root: string; cards: Record<string, Card>; order: string[]; source: string;
  hrefs?: Record<string, string>;
};

/** A card placed: its box in pixels. */
export type Box = { x: number; y: number; w: number; h: number };

/** A block without parts, a box's padding and title room, and the gap between parts. */
const LEAF = { w: 248, h: 128 };
const PAD = 18;
const HEAD = 84;
const GAP = 40;


/** A deck's stage and narration panel, holding `poster` until the script draws the cards, and
 *  `extra` over the stage. */
export function stage(poster = "", extra = ""): string {
  return `<div class="mm-deck"><div class="mm-viewport"><div class="mm-world">${poster}</div>${extra}`
    + `<div class="mm-hint">← ↑ ↓ → pick · Enter open · Esc out · Home overview · Space next</div></div><aside class="mm-panel" aria-live="polite"></aside></div>`;
}

/** What a card is: a page (or folder) of a site, or a section. */
export function kind(deck: Deck, id: string): "page" | "section" {
  return deck.hrefs && !id.includes("#") ? "page" : "section";
}

/** Does a card have a description, beyond its opening words? */
export function described(deck: Deck, id: string): boolean {
  const { face, summary } = deck.cards[id]!;
  return face !== "" && face !== summary.replace(/<[^>]+>/g, "").trim();
}

/** A card's text in brief, for a list to cut where its room ends: its description when it has one,
 *  else its meaning and detail as running text, else its parts' names. */
export function excerpt(deck: Deck, id: string): string {
  const { face, summary, body, kids } = deck.cards[id]!;
  if (described(deck, id)) return face;
  // Each block ends as a sentence, since they run on as one
  const text = `${summary} ${body}`.replace(/<(pre|table|svg)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/([\w)])((?:<[^>]+>)*<\/(?:p|li|h\d)>)/g, "$1.$2").replace(/<\/(p|li|h\d)>/g, " ")
    .replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  return text || kids.map((k) => esc(deck.cards[k]!.title)).join(" · ");
}

/** How much a card holds, in words: every page under it, and its sections (`2 pages · 3 sections`). */
export function tally(deck: Deck, id: string): string {
  const of = (card: string, what: "page" | "section") => deck.cards[card]!.kids.filter((k) => kind(deck, k) === what);
  const under = (card: string): number =>
    of(card, "page").reduce((n, k) => n + (deck.hrefs?.[k] === undefined ? 0 : 1) + under(k), 0);
  const [pages, sections] = [under(id), of(id, "section").length];
  return [pages && `${pages} page${pages > 1 ? "s" : ""}`, sections && `${sections} section${sections > 1 ? "s" : ""}`]
    .filter(Boolean).join(" · ");
}

/** Is a card only what holds others: a folder (or site) with no page of its own, so nothing to tell? */
export function bare(deck: Deck, id: string): boolean {
  return kind(deck, id) === "page" && deck.hrefs?.[id] === undefined;
}

/** The card before (-1) or after (1) `id` in reading order, of those with something to tell. */
export function beside(deck: Deck, id: string, by: 1 | -1): string | undefined {
  let at = deck.order.indexOf(id) + by;
  while (deck.order[at] !== undefined && bare(deck, deck.order[at]!)) at += by;
  return deck.order[at];
}

/** A hue's class number (`.mm-h1`…): the identity hues in turn, 0 for none. */
export function tint(hue: number): number {
  return hue ? (hue - 1) % HUES.length + 1 : 0;
}

/** The box of every card, all open, the root's at the origin. `shape` is the width over height the
 *  layout should suit: a wide view gets more columns. */
function lay(deck: Deck, shape = 1.6): Map<string, Box> {
  const sizes = new Map<string, { w: number; h: number }>();
  const grid = new Map<string, { cols: number[]; rows: number[]; n: number }>();

  // Sizes from the leaves up: an open box is its parts' grid plus padding and title room
  const size = (id: string): { w: number; h: number } => {
    const card = deck.cards[id]!;
    if (!card.kids.length) { sizes.set(id, LEAF); return LEAF; }
    const kids = card.kids.map(size);
    // Columns to suit the view: a short row of up to three when wide, else about √(parts × shape)
    const fits = Math.max(1, Math.round(Math.sqrt(kids.length * shape * (LEAF.h / LEAF.w) * 1.6)));
    const n = Math.min(kids.length, shape >= 1.2 && kids.length <= 3 ? kids.length : fits);
    const cols = Array.from({ length: n }, (_, c) => Math.max(...kids.filter((_, i) => i % n === c).map((k) => k.w)));
    const rows = Array.from({ length: Math.ceil(kids.length / n) }, (_, r) =>
      Math.max(...kids.slice(r * n, r * n + n).map((k) => k.h)));
    grid.set(id, { cols, rows, n });
    const w = Math.max(LEAF.w, PAD * 2 + cols.reduce((a, b) => a + b, 0) + GAP * (cols.length - 1));
    const h = HEAD + PAD + rows.reduce((a, b) => a + b, 0) + GAP * (rows.length - 1);
    const out = { w, h };
    sizes.set(id, out);
    return out;
  };
  size(deck.root);

  // Places from the root down: each part at its grid cell, top-left aligned
  const boxes = new Map<string, Box>();
  const place = (id: string, x: number, y: number) => {
    const { w, h } = sizes.get(id)!;
    const g = grid.get(id);
    boxes.set(id, { x, y, w, h });
    if (!g) return;
    deck.cards[id]!.kids.forEach((kid, i) => {
      const c = i % g.n;
      const r = Math.floor(i / g.n);
      const kx = x + PAD + g.cols.slice(0, c).reduce((a, b) => a + b + GAP, 0);
      const ky = y + HEAD + g.rows.slice(0, r).reduce((a, b) => a + b + GAP, 0);
      place(kid, kx, ky);
    });
  };
  place(deck.root, 0, 0);
  return boxes;
}

/** The deck as a still picture: every card's box and title, each a link (by `href`). */
export function poster(deck: Deck, href: (id: string) => string): string {
  const boxes = lay(deck);
  const root = boxes.get(deck.root)!;
  const cells = deck.order.map((id) => {
    const card = deck.cards[id]!;
    const b = boxes.get(id)!;
    const box = card.kids.length;
    const hue = tint(card.hue);
    const shape = box
      ? `<rect class="mm-box" x="${b.x + .5}" y="${b.y + .5}" width="${b.w - 1}" height="${b.h - 1}" rx="5"/>`
      : `<rect class="mm-chip" x="${b.x + .5}" y="${b.y + .5}" width="${b.w - 1}" height="${b.h - 1}" rx="4"/>`
        + `<rect class="mm-edge" x="${b.x}" y="${b.y}" width="3" height="${b.h}" rx="1.5"/>`;
    const title = `<text class="mm-title" x="${b.x + 14}" y="${b.y + 24}">${esc(fit(card.title, b.w - 28))}</text>`;
    const parts = box ? `<text class="mm-small mm-quiet" x="${b.x + 14}" y="${b.y + 42}">${card.kids.length} sections</text>` : "";
    return `<g class="mm-h${hue}"><a href="${href(id)}"><title>${esc(card.title)}</title>${shape}${title}</a>${parts}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="mm mm-poster" viewBox="-12 -12 ${root.w + 24} ${root.h + 24}"`
    + ` width="${root.w + 24}" role="img" aria-label="${esc(deck.title)}">`
    + `<rect class="mm-ground" x="-12" y="-12" width="${root.w + 24}" height="${root.h + 24}" rx="6"/>`
    + cells.join("") + "</svg>";
}
