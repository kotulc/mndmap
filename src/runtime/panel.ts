/** The deck's narration: the card in focus as text, beside the drawing. Its trail up to the root,
 *  its header (labels, date, reading time) and description, its detail, its pages and sections (listed
 *  in reading order, each with an excerpt) and the cards related to it; then the steps before and after it in reading order.
 *  Every card named in it moves the focus there. */

import { bare, beside, described, excerpt, kind, tally, tint, type Deck, type Label } from "../render/blocks.js";
import { esc } from "../render/text.js";
import type { Shown } from "./deck.js";


/** The panel's text for `id`, its labels as the host shows them; incoming links are listed with outgoing ones. */
export function panel(deck: Deck, id: string, shown: (l: Label) => Shown | null = (l) => ({ text: l.term })): string {
  const card = deck.cards[id]!;
  const go = (to: string, text = deck.cards[to]!.title) =>
    `<button class="mm-go" data-card="${to}">${esc(text)}</button>`;

  const trail: string[] = [];
  for (let up = card.parent; up; up = deck.cards[up]!.parent) trail.unshift(go(up, up === deck.root ? deck.title : undefined));
  const coming = Object.values(deck.cards).flatMap((c) => c.to.filter((t) => t.id === id).map((t) => ({ id: c.id, label: t.label })));
  // A link's text is shown only where it says more than the name of the card it points to
  const row = (arrow: string, other: string, label: string, target: string) =>
    `<li><span class="mm-arrow">${arrow}</span>${go(other)}`
    + (label.toLowerCase() === deck.cards[target]!.title.toLowerCase() ? "" : `<span class="mm-quiet-text">${esc(label)}</span>`)
    + "</li>";
  const out = card.to.map((t) => row("→", t.id, t.label, t.id));
  const into = coming.map((t) => row("←", t.id, t.label, id));
  const prev = beside(deck, id, -1);
  const next = beside(deck, id, 1);
  const read = reading(deck, id);

  // What a page's header says under its title
  const header = (): string => {
    const { labels = [], date, minutes } = card.head ?? {};
    const chips = labels.map(shown).filter((l) => l !== null).map(({ text, href, cls = "" }) => {
      const [open, close] = href ? [`a href="${esc(href)}"`, "a"] : ["span", "span"];
      return `<${open} class="mm-label ${cls}">${esc(text)}</${close}>`;
    });
    const when = date && new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
    const line = [when, minutes && `${minutes} min read`].filter(Boolean).join(" · ");
    return (chips.length ? `<div class="mm-labels">${chips.join("")}</div>` : "") + (line ? `<div class="mm-when">${line}</div>` : "");
  };

  // A page or section: its name and excerpt; a folder's pages are listed under it in turn
  const entry = (k: string): string => {
    const pages = deck.cards[k]!.kids.filter((c) => kind(deck, c) === "page");
    const said = bare(deck, k) ? "" : excerpt(deck, k);
    return `<li><div class="mm-entry" data-card="${k}"><div>${go(k)}${said ? `<p>${said}</p>` : ""}</div></div>`
      + (pages.length ? `<ul class="mm-list mm-h${tint(deck.cards[k]!.hue)}">${pages.map(entry).join("")}</ul>` : "") + "</li>";
  };

  // Pages and sections apart: a folder with a page of its own holds both
  const group = (of: "page" | "section", name: string) => {
    const kids = card.kids.filter((k) => kind(deck, k) === of);
    return kids.length ? `<h3>${name}</h3><ul class="mm-list">${kids.map(entry).join("")}</ul>` : "";
  };
  const mine = kind(deck, id);
  // Where it is: a page among all the site's, a section among its peers; a folder, in neither
  const peers = mine === "page" && deck.hrefs ? deck.order.filter((c) => deck.hrefs?.[c] !== undefined)
    : card.parent ? deck.cards[card.parent]!.kids.filter((k) => kind(deck, k) === mine) : [];
  const place = card.parent && peers.includes(id) ? `${mine} ${peers.indexOf(id) + 1} of ${peers.length}` : "";

  return `<nav class="mm-crumbs">${trail.join('<span class="mm-sep">/</span>') || tally(deck, id)}</nav>`
    + `<div class="mm-card-view">`
    + `<h2 class="mm-card-title mm-h${tint(card.hue)}">${esc(card.title)}${read}</h2>`
    + header() + (described(deck, id) && card.parent ? `<div class="mm-desc">${card.face}</div>` : "")
    + (card.summary ? `<div class="mm-lead mm-md">${card.summary}</div>` : "")
    + (card.body.trim() ? `<div class="mm-body mm-md">${card.body}</div>` : "")
    + group("page", "Pages") + group("section", "Sections")
    + (out.length || into.length ? `<h3>Related</h3><ul class="mm-rel">${[...out, ...into].join("")}</ul>` : "")
    + `</div><nav class="mm-steps" aria-label="Reading order">`
    + `<button class="mm-step" data-card="${prev ?? ""}" ${prev ? "" : "disabled"} aria-label="Previous card">←</button>`
    + `<span class="mm-count-text">${place}</span>`
    + `<button class="mm-step" data-card="${next ?? ""}" ${next ? "" : "disabled"} aria-label="Next card">→</button></nav>`;
}

/** The text each panel is turning to, so a turn overtaken by a newer one leaves the panel to it. */
const turning = new WeakMap<HTMLElement, string>();

/** In a site deck, the link to where a card is in the site's pages; none for a folder without one. */
export function reading(deck: Deck, id: string): string {
  const [url = "", anchor] = id.split("#");
  const page = deck.hrefs?.[url];
  return page === undefined ? "" : `<a class="mm-read" href="${page}${anchor ? `#${anchor}` : ""}"`
    + ` data-read="${esc(id)}">Read the page ↗</a>`;
}

/** Swap the panel's text, the old sliding out and the new in, the way the reader moved. */
export async function turn(host: HTMLElement, html: string, forward: boolean, reduce: boolean) {
  turning.set(host, html);
  const view = host.querySelector<HTMLElement>(".mm-card-view");
  const shift = forward ? 14 : -14;
  if (view && !reduce) {
    await view.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-shift}px)` }],
      { duration: 130, easing: "ease-in", fill: "forwards" }).finished.catch(() => undefined);
  }
  if (turning.get(host) !== html) return;
  host.innerHTML = html;
  host.scrollTop = 0;
  if (reduce) return;
  host.querySelector(".mm-card-view")?.animate(
    [{ opacity: 0, transform: `translateX(${shift}px)` }, { opacity: 1, transform: "none" }],
    { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}
