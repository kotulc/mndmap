/** A deck on its page: one card in focus at a time, its scene on the stage (`scene.ts`), and one
 *  tile of that scene picked, told in the panel (the focus itself, while none is). A card with
 *  nothing to tell starts with its first page picked. A card with parts is shown as its own scene; one without is lit in the scene of
 *  the card holding it. Moving between scenes is always one zoom (`camera.ts`): in to a card where
 *  it is drawn, out to where it is drawn, or out to what holds both cards and in again.
 *
 *  | Move | Does |
 *  |---|---|
 *  | ← ↑ ↓ → | pick the next tile that way |
 *  | Enter, a click on a tile or chip, a card named in the panel | open that card |
 *  | Enter on a tile with no parts (or none picked), a double click on one | read its page, at its heading |
 *  | a click on a drawing in the panel | the drawing full size, over the stage; Esc closes it |
 *  | Esc, Backspace, a click on the ground | drop the pick, where the scene's card tells something itself; else back out to where the scene was opened from by a click, else to the one holding it; what it was is picked |
 *  | Esc held, Home | all the way out |
 *  | Space, Shift+Space, the panel's → and ← | the next card in reading order, the one before |
 *
 *  | Scene | Its tiles |
 *  |---|---|
 *  | the site or a folder | pages, saying what they say and naming their sections; folders as boxes of them |
 *  | a page, or a card in it | its sections, their own parts as chips | */

import { bare, beside, kind, type Box, type Deck, type Label } from "../render/blocks.js";
import { zoom } from "./camera.js";
import { panel, reading, turn } from "./panel.js";
import { nearest, scene, spot, type Way } from "./scene.js";


/** How long a zoom takes, each of the two when going out and in again, and the first scene's rise. */
const ZOOM = 880;
const HOP = 640;
const RISE = 420;

/** The room kept round a scene (over it, the stage's own padding). */
const EDGE = 16;
const FOOT = 30;


/** A label as the host shows it: its text, and where it leads and the class it wears, if any. */
export type Shown = { text: string; href?: string; cls?: string };

/** How a deck starts and stops: the card it opens at (else the url's hash, else the root) and
 *  the one picked in it, a
 *  signal that, aborted, stops it listening (for a host page that keeps running), who to tell
 *  of each card it focuses, and how the host shows a page's label (null, not at all). */
export type Run = {
  start?: string; picked?: string; signal?: AbortSignal; focused?: (id: string) => void; label?: (label: Label) => Shown | null;
};


/** How the focus came to move. */
type By = "start" | "click" | "enter" | "jump" | "out";


/** Run the deck in `host` (holding `.mm-viewport > .mm-world` and `.mm-panel`). */
export function deck(host: HTMLElement, data: Deck, { start, picked, signal, focused, label }: Run = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewport = host.querySelector<HTMLElement>(".mm-viewport")!;
  const world = viewport.querySelector<HTMLElement>(".mm-world")!;
  const side = host.querySelector<HTMLElement>(".mm-panel")!;
  world.replaceChildren();

  /** A site's folders (and its root): cards that hold pages, not sections. */
  const folders = new Set(data.hrefs ? Object.values(data.cards)
    .filter((c) => !c.id.includes("#") && c.kids.some((k) => !k.includes("#"))).map((c) => c.id) : []);

  let focus = data.root;
  let pick: string | null = null;
  let shown: { id: string; el: HTMLElement } | null = null;
  let flight = 0;
  let full: HTMLElement | null = null;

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

  /** The card an address names: itself, or for an old part's (`#heading.item`), its heading's. */
  const known = (id: string) => {
    let at = id;
    while (!data.cards[at] && /\.[^.#/]+$/.test(at)) at = at.replace(/\.[^.#/]+$/, "");
    return data.cards[at] ? at : undefined;
  };

  /** The card whose scene shows `id`: itself, or what holds it when it has no parts. */
  const staged = (id: string) => (data.cards[id]!.kids.length ? id : data.cards[id]!.parent ?? id);

  /** `id` and every card holding it, from it up. */
  const line = (id: string) => {
    const out: string[] = [];
    for (let c: string | null = id; c; c = data.cards[c]!.parent) out.push(c);
    return out;
  };

  /** Light the tile picked in a scene; the scene itself, while none is. */
  const mark = (el: HTMLElement) => {
    el.classList.toggle("mm-focus", !pick && el.dataset.scene === focus);
    for (const c of el.querySelectorAll<HTMLElement>(".mm-cell")) c.classList.toggle("mm-focus", c.dataset.card === pick);
  };

  /** `id`'s scene, built for this window's size; not shown yet. */
  const make = (id: string) => {
    const el = built.get(id) ?? scene(world, data, id, folders, stage());
    if (!built.has(id)) el.remove();
    built.set(id, el);
    return el;
  };

  /** The tile of a scene that shows `id`, or what holds it; a box shows by its first tile. */
  const tiled = (el: HTMLElement, id: string) => {
    for (const c of line(id)) {
      const hit = el.querySelector<HTMLElement>(`:is(.mm-cell,.mm-group)[data-card="${CSS.escape(c)}"]`);
      const cell = hit?.classList.contains("mm-group") ? hit.querySelector<HTMLElement>(".mm-cell") : hit;
      if (cell) return cell.dataset.card!;
    }
    return null;
  };

  /** The tile picked as a scene opens: its first page, when it has nothing to tell itself. */
  const first_pick = (id: string) => {
    const cells = [...make(id).querySelectorAll<HTMLElement>(".mm-cell")].map((c) => c.dataset.card!);
    return bare(data, id) ? cells.find((c) => kind(data, c) === "page") ?? null : null;
  };

  /** The card the panel tells. */
  const told = () => pick ?? focus;

  /** Tell a card, turned to from `before`, the way the reader moved. */
  const tell = (before: string, still = reduce) => {
    turn(side, panel(data, told(), label), data.order.indexOf(told()) >= data.order.indexOf(before), still);
  };

  /** Pick a tile of the scene shown. */
  const choose = (id: string | null) => {
    const before = told();
    pick = id;
    if (shown) mark(shown.el);
    if (told() !== before) tell(before);
  };

  /** Show `id`'s scene in place of the one shown, zooming in `ms`. */
  const go = async (id: string, ms: number) => {
    const last = shown;
    const el = make(id);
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

  /** Move the focus to a card, zooming to its scene. A move made mid-zoom lands that zoom first. */
  const show = async (asked: string, by: By = "jump") => {
    const first = by === "start";
    shrink();
    const id = known(asked);
    if (!id) return;
    const to = staged(id);
    if (id === focus && !first) { choose(to === id ? first_pick(id) : id); return; }
    const [before, was] = [focus, told()];
    const holders = line(id);
    for (const c of opened.keys()) if (!holders.includes(c)) opened.delete(c);
    if (by === "click" && holders.slice(1).includes(before)) opened.set(id, before);
    else if (by !== "out") opened.delete(id);
    focus = id;
    const ticket = ++flight;

    // A card without parts is picked where it is drawn; going out, what was left is
    land();
    const el = make(to);
    pick = to !== id ? id : by === "out" ? tiled(el, was)
      : first && picked && data.cards[picked] ? tiled(el, picked) : first_pick(id);
    tell(was, reduce || first);
    if (location.hash.slice(1) !== id) history.replaceState(history.state, "", `#${id}`);
    focused?.(id);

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

  /** Show the scene in focus at once, landing any zoom on its way there. */
  const arrive = () => {
    flight++;
    land();
    if (shown?.id !== staged(focus)) go(staged(focus), 0);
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
    // A label leads out of the deck, though it is drawn in a card's entry
    if ((e.target as Element).closest("a.mm-label")) return;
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
  const step = (by: 1 | -1) => show(beside(data, told(), by) ?? told());

  /** Back a step: the pick dropped, telling the card in focus, when it has something to tell (or a
   *  card without parts in focus, its scene's card told); else out a scene, past whatever is drawn
   *  in the one shown. */
  const up = () => {
    if (pick && pick !== focus && !bare(data, focus)) { arrive(); choose(null); return; }
    // A card lit in the scene of the one holding it: back to that one, told
    if (staged(focus) !== focus && !bare(data, staged(focus))) { show(staged(focus)); return; }
    const from = staged(focus);
    let to: string | null = focus;
    while (to && staged(to) === from) to = opened.get(to) ?? data.cards[to]!.parent;
    if (to) show(to, "out");
  };
  const top = () => { if (staged(focus) !== data.root) show(data.root, "out"); };

  /** Pick the nearest tile one way; the first, when none is picked. */
  const move = (way: Way) => {
    arrive();
    const next = nearest(shown!.el, pick, way);
    if (next) choose(next);
  };
  const open = () => {
    if (pick && pick !== focus && data.cards[pick]!.kids.length) show(pick, "enter");
    else read(told());
  };

  /** Read a card's page, at its heading: its panel link, clicked in the panel, so the host may take
   *  it as it would the link (the panel may not show it yet). */
  const read = (id: string) => {
    const link = document.createRange().createContextualFragment(reading(data, id)).firstElementChild;
    if (!(link instanceof HTMLAnchorElement)) return;
    link.hidden = true;
    side.append(link);
    link.click();
    link.remove();
  };

  // A tile or chip with no parts, double clicked, is read
  host.addEventListener("dblclick", (e) => {
    const id = named(e)?.dataset.card;
    if (id && viewport.contains(e.target as Node) && !data.cards[id]!.kids.length) read(id);
  });

  /** A drawing in the panel full size over the stage (fitted, at most twice its own size), until
   *  Esc, a click or a move. */
  const enlarge = (svg: SVGSVGElement) => {
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.style.maxWidth = `${svg.viewBox.baseVal.width * 2}px`;
    full = Object.assign(document.createElement("div"), { className: "mm-full" });
    full.append(copy);
    // Its own click closes it, not going out a scene as the stage's ground does
    full.addEventListener("click", (e) => { e.stopPropagation(); shrink(); });
    viewport.append(full);
  };
  const shrink = () => { full?.remove(); full = null; };
  side.addEventListener("click", (e) => {
    const svg = (e.target as Element).closest<SVGSVGElement>("svg.mm-flow");
    if (svg && !(e.target as Element).closest("a")) enlarge(svg);
  });

  document.addEventListener("keydown", (e) => {
    const at = e.target as Element;
    if (e.altKey || e.ctrlKey || e.metaKey || at.closest("input, textarea, select, [contenteditable]")) return;
    // A button or link with the keyboard's focus keeps the keys that press it
    if ((e.key === "Enter" || e.key === " ") && at.closest("a, button, summary")) return;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => move("left"), ArrowRight: () => move("right"), ArrowUp: () => move("up"), ArrowDown: () => move("down"),
      Enter: () => { if (!e.repeat) open(); }, " ": () => { step(e.shiftKey ? -1 : 1); },
      Escape: full ? shrink : e.repeat ? top : up, Backspace: up, Home: top,
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key]!(); }
  }, { signal });
  addEventListener("hashchange", () => show(decodeURIComponent(location.hash.slice(1)) || data.root), { signal });

  // A window resized lays the scene anew, unless the deck is no longer shown
  const resized = new ResizeObserver(() => {
    if (!shown || !viewport.clientWidth || !viewport.clientHeight) return;
    flight++;
    const was = shown;
    built.clear();
    shown = null;
    land();
    was.el.remove();
    const el = make(staged(focus));
    choose(pick && tiled(el, pick));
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

  // Arrival: the first scene rises in, the keys its own
  viewport.tabIndex = -1;
  viewport.focus({ preventScroll: true });
  const hash = decodeURIComponent(location.hash.slice(1));
  show([start, hash].map((id) => id && known(id)).find((id) => id) ?? data.root, "start");
  if (!reduce) {
    world.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
      { duration: RISE, easing: "cubic-bezier(.2,.8,.2,1)" });
  }
}
