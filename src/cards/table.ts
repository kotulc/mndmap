/** A table of cards: one scene shown at a time, and moving between scenes always one zoom: in to a card
 *  where it is drawn, out to where it is drawn, or out to what holds both and in again. */
import type { Box } from "../layout";
import type { Light } from "../lights";
import { scene, spot } from "./scene";
import { line, type Tree } from "./tree";
import { zoom } from "./zoom";


// How long a zoom takes, and each of the two when going out and in again
const ZOOM = 880;
const HOP = 640;

// The looks a frame gives a card (src/lights.ts)
const LOOKS = ["mm-hidden", "mm-marked", "mm-unlit", "mm-past", "mm-in-shift", "mm-in-zoom", "mm-in-none"];


/** The cards of a tree drawn in `host`, which they fill: `show` opens one's scene (at once when
 *  `still`, or the first time), `light` gives cards their frame's looks, `close` lets go. */
export function table(host: HTMLElement, of: Tree, still: boolean) {
  // Scenes already built for this size, so going back out builds nothing
  const built = new Map<string, HTMLElement>();
  let shown: { id: string; el: HTMLElement } | undefined;
  let wanted = of.root;
  let looks = new Map<string, Light>();
  let flight = 0;
  // Whole pixels, and never one more than there is: `clientHeight` rounds up, and a last row's edge would be cut
  const stage = (): Box => { const { width, height } = getComputedStyle(host); return { x: 0, y: 0, w: Math.floor(parseFloat(width)), h: Math.floor(parseFloat(height)) }; };

  // A scene's cards given their looks; what a lit card holds is lit with it
  const paint = (el: HTMLElement) => {
    const within = line(of, el.dataset.scene!).some((id) => looks.get(id)?.className.includes("mm-marked"));
    for (const card of el.querySelectorAll<HTMLElement>(".mm-cell, .mm-group")) {
      const look = (looks.get(card.dataset.card!)?.className ?? "").split(" ");
      for (const c of LOOKS) card.classList.toggle(c, look.includes(c) && !(within && c === "mm-unlit"));
      card.tabIndex = look.includes("mm-hidden") ? -1 : 0;
    }
    // The open card itself is only marked: its scene ringed
    el.classList.toggle("mm-marked", !!looks.get(el.dataset.scene!)?.className.includes("mm-marked"));
  };

  // `id`'s scene, built for this size; not shown yet
  const make = (id: string) => {
    let el = built.get(id);
    if (!el) {
      el = scene(host, of, id, stage());
      el.remove();
      built.set(id, el);
    }
    paint(el);
    return el;
  };

  // Land a zoom in flight: only the scene shown stays
  const land = () => {
    for (const a of host.getAnimations({ subtree: true })) if (!(a instanceof CSSTransition)) a.cancel();
    host.querySelectorAll(".mm-ghost").forEach((g) => g.remove());
    for (const el of [...host.children]) if (el !== shown?.el) el.remove();
  };

  // Show `id`'s scene in place of the one shown, zooming in `ms`
  const go = async (id: string, ms: number) => {
    const last = shown;
    const el = make(id);
    host.append(el);
    shown = { id, el };
    if (last && ms) {
      const out = line(of, last.id).includes(id);
      const [outer, inner] = out ? [shown, last] : [last, shown];
      host.append(inner.el);
      const where = spot(outer.el, of, inner.id);
      if (where) await zoom(outer.el, inner.el, where, stage(), ms, out);
    }
    if (last && last.el !== shown.el) last.el.remove();
  };

  const show = async (id: string) => {
    wanted = id;
    if (!host.clientWidth || !host.clientHeight) return;
    const ticket = ++flight;
    land();
    if (shown?.id === id) return;
    if (still || !shown) { await go(id, 0); return; }
    const [ups, downs] = [line(of, shown.id), line(of, id)];
    const over = downs.find((c) => ups.includes(c))!;
    const stops = over === shown.id || over === id ? [id] : [over, id];
    for (const stop of stops) {
      if (ticket !== flight) return;
      await go(stop, stops.length > 1 ? HOP : ZOOM);
    }
  };

  // A stage resized lays its scene anew
  let size = `${host.clientWidth}x${host.clientHeight}`;
  const sized = new ResizeObserver(() => {
    const now = `${host.clientWidth}x${host.clientHeight}`;
    if (now === size) return;
    size = now;
    shown = undefined;
    land();
    built.clear();
    void show(wanted);
  });
  sized.observe(host);

  return {
    show,
    light: (to: Map<string, Light>) => { looks = to; for (const el of built.values()) paint(el); },
    close: () => { flight++; sized.disconnect(); shown = undefined; land(); },
  };
}
