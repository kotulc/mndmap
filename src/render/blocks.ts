/** A deck of cards laid out as nested blocks: a card with parts is a box holding them in a grid,
 *  a card without is a block of fixed size. Laid out once, so the camera moves over one drawing.
 *  Shared by the build and the deck's page script. */

import { esc } from "./text.js";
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

/** A deck's stage and narration panel, empty until the script draws the cards. */
export function stage(): string {
  return `<div class="mm-deck"><div class="mm-viewport"><div class="mm-world"></div>`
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

