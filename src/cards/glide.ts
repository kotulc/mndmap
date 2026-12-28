/** Cards kept from one arrangement to the next move to their new places, so a reader follows them. */

/** Where cards stood: each one's box on the screen, by id. */
export type Stood = Map<string, DOMRect>;

const MS = 620;


/** Where every card in `host` stands, on a slide of cards or in a drawing. */
export function stood(host: Element): Stood {
  const out: Stood = new Map();
  for (const el of host.querySelectorAll<HTMLElement>(".mm-cell, .mm-group, .react-flow__node")) {
    const id = el.dataset.card ?? el.dataset.id;
    if (id && el.offsetWidth) out.set(id, el.getBoundingClientRect());
  }
  return out;
}


/** Move the cards now in `host` from where they stood; those that stood nowhere fade in. False when
 *  none did. Set at its new size and moved there by its box, so no text is stretched. */
export function glide(host: Element, from: Stood): boolean {
  const cards = [...host.querySelectorAll<HTMLElement>(".mm-scene-root > .mm-scene-body > :is(.mm-cell, .mm-group)")];
  if (!cards.some((c) => from.has(c.dataset.card!))) return false;
  const home = cards[0]!.offsetParent!.getBoundingClientRect();
  for (const c of cards) {
    const was = from.get(c.dataset.card!);
    const to = { left: c.style.left, top: c.style.top, width: c.style.width, height: c.style.height };
    if (was) c.animate([{ left: `${was.x - home.x}px`, top: `${was.y - home.y}px`, width: `${was.width}px`, height: `${was.height}px` }, to],
      { duration: MS, easing: "cubic-bezier(.4, 0, .15, 1)" });
    else c.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, {}], { duration: MS });
  }
  for (const j of host.querySelectorAll(".mm-next")) j.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, {}], { duration: MS });
  return true;
}
