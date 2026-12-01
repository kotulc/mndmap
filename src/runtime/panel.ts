/** The deck's narration: the card in focus as text, beside the drawing. Its trail up to the root,
 *  its one-line meaning, its detail, its pages and sections and the cards related to it; then the steps before and
 *  after it in reading order. Every card named in it is a button that moves the focus there. */

import { kind, tint, type Deck } from "../render/blocks.js";
import { esc } from "../render/text.js";


/** The panel's text for `id`; incoming links are listed with outgoing ones. */
export function panel(deck: Deck, id: string): string {
  const card = deck.cards[id]!;
  const at = deck.order.indexOf(id);
  const go = (to: string, text = deck.cards[to]!.title, cls = "") =>
    `<button class="mm-go${cls}" data-card="${to}">${esc(text)}</button>`;

  const trail: string[] = [];
  for (let up = card.parent; up; up = deck.cards[up]!.parent) trail.unshift(go(up));
  const coming = Object.values(deck.cards).flatMap((c) => c.to.filter((t) => t.id === id).map((t) => ({ id: c.id, label: t.label })));
  // A link's text is shown only where it says more than the name of the card it points to
  const row = (arrow: string, other: string, label: string, target: string) =>
    `<li><span class="mm-arrow">${arrow}</span>${go(other)}`
    + (label.toLowerCase() === deck.cards[target]!.title.toLowerCase() ? "" : `<span class="mm-quiet-text">${esc(label)}</span>`)
    + "</li>";
  const out = card.to.map((t) => row("→", t.id, t.label, t.id));
  const into = coming.map((t) => row("←", t.id, t.label, id));
  const prev = deck.order[at - 1];
  const next = deck.order[at + 1];
  // In a site deck, where the card is in the site's pages
  const [url = "", anchor] = id.split("#");
  const page = deck.hrefs?.[url];
  const read = page === undefined ? "" : `<a class="mm-read" href="${page}${anchor ? `#${anchor}` : ""}"`
    + ` data-read="${esc(id)}">Read the page ↗</a>`;

  // Pages and sections apart: a folder with a page of its own holds both
  const group = (of: "page" | "section", name: string) => {
    const kids = card.kids.filter((k) => kind(deck, k) === of);
    return kids.length ? `<h3>${name}</h3><div class="mm-parts">${kids.map((k) => go(k, undefined, " mm-part")).join("")}</div>` : "";
  };
  const mine = kind(deck, id);
  const peers = card.parent ? deck.cards[card.parent]!.kids.filter((k) => kind(deck, k) === mine) : [];

  return `<nav class="mm-crumbs">${trail.join('<span class="mm-sep">/</span>')}</nav>`
    + `<div class="mm-card-view">`
    + `<div class="mm-eyebrow">${card.parent ? `${mine} ${peers.indexOf(id) + 1} of ${peers.length}` : "overview"}</div>`
    + `<h2 class="mm-card-title mm-h${tint(card.hue)}">${esc(card.title)}</h2>`
    + (card.summary ? `<div class="mm-lead">${card.summary}</div>` : "")
    + read + (card.body.trim() ? `<div class="mm-body">${card.body}</div>` : "")
    + group("page", "Pages") + group("section", "Sections")
    + (out.length || into.length ? `<h3>Related</h3><ul class="mm-rel">${[...out, ...into].join("")}</ul>` : "")
    + `</div><footer class="mm-steps">`
    + `<button class="mm-step" data-card="${prev ?? ""}" ${prev ? "" : "disabled"} aria-label="Previous card">←</button>`
    + `<span class="mm-count-text">${at + 1} / ${deck.order.length}</span>`
    + `<button class="mm-step" data-card="${next ?? ""}" ${next ? "" : "disabled"} aria-label="Next card">→</button></footer>`;
}

/** The text each panel is turning to, so a turn overtaken by a newer one leaves the panel to it. */
const turning = new WeakMap<HTMLElement, string>();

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
