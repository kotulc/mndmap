/** A deck on its page: one card in focus at a time, told in the panel, its scene on the stage
 *  (`scene.ts`). A card with parts is shown as its own scene; one without is lit in the scene of
 *  the card holding it. Moving between scenes is always one zoom (`camera.ts`): in to a card where
 *  it is drawn, out to where it is drawn, or out to what holds both cards and in again.
 *
 *  | Move | Does |
 *  |---|---|
 *  | → ↓ Space, the panel's → | the next card in reading order |
 *  | ← ↑, the panel's ← | the one before |
 *  | Esc, Backspace, a click on the ground | back out to where this card was opened from, else to the card that holds it |
 *  | Esc held, Home | all the way out |
 *  | a click on a block, a card named in the panel | that card |
 *
 *  | Scene | Its tiles |
 *  |---|---|
 *  | the site or a folder | pages, saying what they say and naming their sections; folders as boxes of them |
 *  | a page, or a card in it | its sections, their own parts as chips | */

import type { Box, Deck } from "../render/blocks.js";
import { zoom } from "./camera.js";
import { panel, turn } from "./panel.js";
import { scene, spot } from "./scene.js";


/** How long a zoom takes, each of the two when going out and in again, and the first scene's rise. */
const ZOOM = 880;
const HOP = 640;
const RISE = 420;

/** The room kept round a scene (over it, the stage's own padding). */
const EDGE = 16;
const FOOT = 30;


/** How a deck starts and stops: the card it opens at (else the url's hash, else the root), a
 *  signal that, aborted, stops it listening (for a host page that keeps running), and who to tell
 *  of each card it focuses. */
export type Run = { start?: string; signal?: AbortSignal; focused?: (id: string) => void };


/** How the focus came to move. */
type By = "start" | "click" | "jump" | "out";


/** Run the deck in `host` (holding `.mm-viewport > .mm-world` and `.mm-panel`). */
export function deck(host: HTMLElement, data: Deck, { start, signal, focused }: Run = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewport = host.querySelector<HTMLElement>(".mm-viewport")!;
  const world = viewport.querySelector<HTMLElement>(".mm-world")!;
  const side = host.querySelector<HTMLElement>(".mm-panel")!;
  world.replaceChildren();

  /** A site's folders (and its root): cards that hold pages, not sections. */
  const folders = new Set(data.hrefs ? Object.values(data.cards)
    .filter((c) => !c.id.includes("#") && c.kids.some((k) => !k.includes("#"))).map((c) => c.id) : []);

  let focus = data.root;
  let shown: { id: string; el: HTMLElement } | null = null;
  let flight = 0;

  /** The card each was opened from by a click on the stage, for the focus and what holds it: where
   *  going back out returns to. Each holds the card opened, so going out always ends at the root. */
  const opened = new Map<string, string>();

  /** Scenes already built for this window's size, so going back out builds nothing. */
  const built = new Map<string, HTMLElement>();


  /** Where a scene is drawn: the stage, less the room round it and the hint's under it. */
  const stage = (): Box => {
    const y = parseFloat(getComputedStyle(viewport).paddingTop);
    return { x: EDGE, y, w: viewport.clientWidth - EDGE * 2, h: viewport.clientHeight - y - FOOT };
  };

  /** The card whose scene shows `id`: itself, or what holds it when it has no parts. */
  const staged = (id: string) => (data.cards[id]!.kids.length ? id : data.cards[id]!.parent ?? id);

  /** `id` and every card holding it, from it up. */
  const line = (id: string) => {
    const out: string[] = [];
    for (let c: string | null = id; c; c = data.cards[c]!.parent) out.push(c);
    return out;
  };

  /** Light the card in focus in a scene; the scene itself, when it is the scene's. */
  const mark = (el: HTMLElement) => {
    el.classList.toggle("mm-focus", el.dataset.scene === focus);
    for (const c of el.querySelectorAll<HTMLElement>("[data-card]")) c.classList.toggle("mm-focus", c.dataset.card === focus);
  };

  /** Show `id`'s scene in place of the one shown, zooming in `ms`. */
  const go = async (id: string, ms: number) => {
    const last = shown;
    const el = built.get(id) ?? scene(world, data, id, folders, stage());
    built.set(id, el);
    world.append(el);
    const next = { id, el };
    shown = next;
    mark(next.el);
    if (last && ms) {
      const out = line(last.id).includes(id);
      const [outer, inner] = out ? [next, last] : [last, next];
      world.append(inner.el);
      const where = spot(outer.el, data, inner.id);
      if (where) await zoom(outer.el, inner.el, where, stage(), ms, out);
    }
    last?.el.remove();
  };

  /** Move the focus to a card (opened by a click on the stage, gone back out to, or jumped to), telling it in the panel and zooming to its scene. A move made
   *  mid-zoom lands that zoom first. */
  const show = async (id: string, by: By = "jump") => {
    const first = by === "start";
    if (!data.cards[id] || (id === focus && !first)) return;
    const before = focus;
    const holders = line(id);
    for (const c of opened.keys()) if (!holders.includes(c)) opened.delete(c);
    if (by === "click" && holders.slice(1).includes(before)) opened.set(id, before);
    else if (by !== "out") opened.delete(id);
    focus = id;
    const ticket = ++flight;
    turn(side, panel(data, id), data.order.indexOf(id) >= data.order.indexOf(before), reduce || first);
    if (location.hash.slice(1) !== id) history.replaceState(history.state, "", `#${id}`);
    focused?.(id);

    land();
    const to = staged(id);
    if (shown?.id === to) { mark(shown.el); return; }
    if (first || reduce || !shown) { await go(to, 0); return; }
    const [ups, downs] = [line(shown.id), line(to)];
    const over = downs.find((c) => ups.includes(c))!;
    const stops = over === shown.id || over === to ? [to] : [over, to];
    for (const stop of stops) {
      if (ticket !== flight) return;
      await go(stop, stops.length > 1 ? HOP : ZOOM);
    }
  };

  /** Land a zoom in flight: only the scene shown stays. */
  const land = () => {
    for (const a of world.getAnimations({ subtree: true })) a.cancel();
    world.querySelectorAll(".mm-ghost").forEach((g) => g.remove());
    for (const el of [...world.children]) if (el !== shown?.el) el.remove();
  };

  // In a site deck, a link to a page that is a card moves the focus there; reading a page asks
  // the host page to show it when the host said it would (`?host`), else the link is followed
  const hosted = parent !== window && new URLSearchParams(location.search).has("host");
  const pages = new Map(Object.entries(data.hrefs ?? {})
    .map(([url, h]) => [new URL(h, location.href).pathname, url]));
  const carded = (a: HTMLAnchorElement) => {
    const to = new URL(a.getAttribute("href")!, location.href);
    const url = to.origin === location.origin ? pages.get(to.pathname) : undefined;
    const id = url !== undefined && to.hash ? `${url}#${decodeURIComponent(to.hash.slice(1))}` : url;
    return id !== undefined && data.cards[id] ? id : url;
  };

  // Moving: blocks and named cards focus; the ground goes up; keys step through reading order
  const named = (e: Event) => (e.target as Element).closest<HTMLElement>("[data-card]");
  host.addEventListener("click", (e) => {
    const go = named(e);
    if (go?.dataset.card) {
      e.preventDefault();
      show(go.dataset.card, viewport.contains(go) ? "click" : "jump");
      return;
    }
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (a?.dataset.read && hosted) {
      e.preventDefault();
      parent.postMessage({ mndmap: "read", id: a.dataset.read }, location.origin);
      return;
    }
    const to = a && !a.dataset.read ? carded(a) : undefined;
    if (to !== undefined && data.cards[to]) { e.preventDefault(); show(to); return; }
    if (viewport.contains(e.target as Node) && !(e.target as Element).closest("a")) up();
  });
  const step = (by: number) => show(data.order[data.order.indexOf(focus) + by] ?? focus);
  const up = () => show(opened.get(focus) ?? data.cards[focus]!.parent ?? focus, "out");
  const top = () => show(data.root, "out");
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest("input, textarea")) return;
    const keys: Record<string, () => void> = {
      ArrowRight: () => step(1), ArrowDown: () => step(1), " ": () => step(1),
      ArrowLeft: () => step(-1), ArrowUp: () => step(-1), Escape: e.repeat ? top : up, Backspace: up, Home: top,
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key]!(); }
  }, { signal });
  addEventListener("hashchange", () => show(decodeURIComponent(location.hash.slice(1)) || data.root), { signal });

  // A window resized lays the scene anew
  const resized = new ResizeObserver(() => {
    if (!shown) return;
    flight++;
    const was = shown;
    built.clear();
    shown = null;
    land();
    was.el.remove();
    go(staged(focus), 0);
  });
  resized.observe(viewport);
  signal?.addEventListener("abort", () => resized.disconnect());

  // A swipe across the drawing or the panel steps, as a feed is read on a phone
  let touch: { x: number; y: number } | null = null;
  host.addEventListener("pointerdown", (e) => { touch = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY }; });
  host.addEventListener("pointerup", (e) => {
    const dx = touch ? e.clientX - touch.x : 0;
    if (touch && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - touch.y) * 1.5) step(dx < 0 ? 1 : -1);
    touch = null;
  });

  // Arrival: the first scene rises in
  const hash = decodeURIComponent(location.hash.slice(1));
  show([start, hash].find((id) => id && data.cards[id]) ?? data.root, "start");
  if (!reduce) {
    world.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
      { duration: RISE, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
}
