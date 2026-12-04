/** A scene: one card open, filling the stage. Its parts are tiles, each filled with what it says
 *  and chips naming its own parts; a folder is a box of tiles. Everything is set in the scene at
 *  the size it is read, so nothing is added, dropped or moved while the camera zooms. */

import { described, tally, tint, type Box, type Deck } from "../render/blocks.js";
import { esc } from "../render/text.js";
import { tile } from "../render/tiles.js";


/** The room a scene keeps inside its edge, and its title's room above its tiles. */
const PAD = 12;
const HEAD = 46;
const FACED = 68;

/** The sizes a tile's name (and all in it, in step) is tried at, largest first: those everything
 *  is shown at, and those it may shrink to. */
const LARGE = [24, 22, 20, 18, 16.5, 15];
const PLAIN = 18;
const SIZES = [15, 14, 13, 12, 11, 10];

/** A line of a tile's text, and the room its name should leave below it. */
const LINE = 20;
const BELOW = 36;

/** An excerpt's share of the room under a name, and the most lines of it shown. */
const SHARE = .4;
const LINES = 40;


/** `id`'s scene at `w` by `h`, added to `host` and fitted. */
export function scene(host: HTMLElement, deck: Deck, id: string, folders: Set<string>, box: Box): HTMLElement {
  const card = deck.cards[id]!;
  const top = card.face ? FACED : HEAD;
  const boxes = tile(deck, id, new Set(card.kids.filter((k) => folders.has(k))),
    box.w - PAD * 2 - 2, box.h - top - PAD - 2);
  const el = document.createElement("section");
  el.className = `mm-scene mm-h${tint(card.hue)}`;
  el.dataset.scene = id;
  Object.assign(el.style, at(box));
  el.innerHTML = `<div class="mm-scene-body" style="width:${box.w - 2}px;height:${box.h - 2}px">`
    + card.kids.map((k) => part(deck, k, boxes, { x: -PAD, y: -top })).join("")
    + `</div><header class="mm-scene-head" style="width:${box.w - 2}px">${head(deck, id)}`
    + (card.face ? `<div class="mm-face">${card.face}</div>` : "") + "</header>";
  host.append(el);
  fit([...el.querySelectorAll<HTMLElement>(".mm-cell")]);
  return el;
}

/** Where `id`, or the nearest card holding it, is drawn in a scene, from the scene's corner: its tile,
 *  box or chip, never a link naming it in some tile's text, nor a chip that did not fit. */
export function spot(el: HTMLElement, deck: Deck, id: string): { el: HTMLElement; box: Box } | null {
  for (let c: string | null = id; c; c = deck.cards[c]!.parent) {
    const hit = [...el.querySelectorAll<HTMLElement>(`:is(.mm-group,.mm-cell,.mm-chips li)[data-card="${CSS.escape(c)}"]`)]
      .find((e) => e.offsetWidth);
    if (!hit) continue;
    const box = { x: 1, y: 1, w: hit.offsetWidth, h: hit.offsetHeight };
    for (let n: HTMLElement | null = hit; n && !n.classList.contains("mm-scene-body"); n = n.offsetParent as HTMLElement | null) {
      box.x += n.offsetLeft + (n === hit ? 0 : n.clientLeft);
      box.y += n.offsetTop + (n === hit ? 0 : n.clientTop);
    }
    return { el: hit, box };
  }
  return null;
}

/** A way to move on the stage. */
export type Way = "left" | "right" | "up" | "down";

/** The tile of a scene nearest the one showing `id`, one way: by the gap to it, what it is off to the
 *  side (dearer), and how far their middles are apart. The scene's first, from none. */
export function nearest(el: HTMLElement, id: string | null, way: Way): string | undefined {
  const cells = [...el.querySelectorAll<HTMLElement>(".mm-cell")];
  const here = cells.find((c) => c.dataset.card === id);
  if (!here) return cells[0]?.dataset.card;

  // Each tile's span along the way moved and across it, from the window's own corner
  const flat = way === "left" || way === "right";
  const spans = (c: HTMLElement) => {
    const { left, right, top, bottom } = c.getBoundingClientRect();
    const [x, y] = [[left, right], [top, bottom]] as [[number, number], [number, number]];
    return flat ? [x, y] as const : [y, x] as const;
  };
  const [[from, to], [near, far]] = spans(here);
  const ahead = way === "right" || way === "down";
  const ranked = cells.filter((c) => c !== here).map((c) => {
    const [[a, b], [c0, c1]] = spans(c);
    const gap = ahead ? a - to : from - b;
    return { c, gap, cost: gap + 2 * Math.max(0, c0 - far, near - c1) + .3 * Math.abs(c0 + c1 - near - far) / 2 };
  }).filter(({ gap }) => gap > -2).sort((p, q) => p.cost - q.cost);
  return ranked[0]?.c.dataset.card;
}

/** A box as an element's place and size. */
export function at(b: Box) {
  return { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` };
}


/** A part as a tile, or as a box of its own parts' tiles when they were laid; placed from `from`,
 *  its holder's corner. */
function part(deck: Deck, id: string, boxes: Map<string, Box>, from: { x: number; y: number }): string {
  const card = deck.cards[id]!;
  const b = boxes.get(id)!;
  const style = `left:${b.x - from.x}px;top:${b.y - from.y}px;width:${b.w}px;height:${b.h}px`;
  const open = card.kids.length > 0 && boxes.has(card.kids[0]!);
  if (open) {
    // A box's parts are placed inside its border
    const inner = { x: b.x + 1, y: b.y + 2 };
    return `<div class="mm-group mm-h${tint(card.hue)}" data-card="${id}" style="${style}">${head(deck, id)}`
      + card.kids.map((k) => part(deck, k, boxes, inner)).join("") + "</div>";
  }
  // What it says: its description, when it has one, its meaning and its detail, as they are written
  const said = (described(deck, id) ? `<p>${card.face}</p>` : "") + card.summary + card.body;
  const chips = card.kids.map((k) => `<li data-card="${k}">${esc(deck.cards[k]!.title)}`
    + `${deck.cards[k]!.face ? `<span class="mm-sub">${deck.cards[k]!.face}</span>` : ""}</li>`).join("");
  return `<div class="mm-cell mm-h${tint(card.hue)}" data-card="${id}" style="${style}">${head(deck, id, false)}`
    + `<div class="mm-said mm-md">${said}</div>${chips ? `<ul class="mm-chips">${chips}</ul>` : ""}</div>`;
}

/** A card's name and, unless its chips tell (a tile's), how much it holds. */
function head(deck: Deck, id: string, told = true): string {
  const card = deck.cards[id]!;
  return `<div class="mm-name"><span class="mm-title">${broken(card.title)}</span>`
    + (told && card.kids.length ? `<span class="mm-count">${tally(deck, id)}</span>` : "") + "</div>";
}

/** A name that may break after the joints of an identifier (`test_sort_array`, `a/b.js`). */
function broken(title: string): string {
  return title.split(/(?<=[_/.]|\w\()/).map(esc).join("<wbr>");
}

/** A tile being fitted: it asks whether what it set fits, and is told once every tile has asked. */
type Fitting = Generator<() => boolean, void, boolean>;

/** Fit every tile in step, so the page is laid out once a step, not once a tile. */
function fit(tiles: HTMLElement[]) {
  let live = tiles.map((el) => ({ run: settle(el), ask: (() => true) as () => boolean }));
  let told = live.map(() => true);
  while (live.length) {
    live = live.filter((f, i) => {
      const { value, done } = f.run.next(told[i]!);
      if (!done) f.ask = value;
      return !done;
    });
    told = live.map((f) => f.ask());
  }
}

/** Fit a tile's contents: all of them, at the largest size they fit whole. When they don't at any,
 *  its name at the largest size that fits whole and leaves room for a line, then an excerpt of its
 *  text and as many chips as fit, the rest counted; without chips, its text, fading where it ends. */
function* settle(el: HTMLElement): Fitting {
  const name = el.querySelector<HTMLElement>(".mm-name")!;
  const title = name.querySelector<HTMLElement>(".mm-title")!;
  const said = el.querySelector<HTMLElement>(".mm-said")!;
  const list = el.querySelector<HTMLElement>(".mm-chips");
  const tells = !!said.textContent!.trim() || !!said.querySelector("img,svg");
  if (!tells) said.classList.add("mm-none");

  const named = () => name.scrollWidth <= name.clientWidth && title.scrollWidth <= title.clientWidth;
  const left = () => el.clientHeight - name.offsetTop - name.offsetHeight;
  const whole = () => named() && said.scrollHeight <= said.clientHeight + 1
    && left() >= (tells ? said.offsetHeight : 0) + (list?.offsetHeight ?? 0);
  const tries = function* (sizes: number[], fits: () => boolean): Generator<() => boolean, boolean, boolean> {
    for (const size of sizes) {
      el.style.setProperty("--z", String(size / SIZES[0]!));
      el.classList.toggle("mm-small", size < 13);
      if (yield fits) return true;
    }
    return false;
  };

  // A tile of names alone keeps near the others' size
  const large = tells ? LARGE : LARGE.filter((size) => size <= PLAIN);

  el.classList.add("mm-rows");
  if (yield* tries(large, whole)) return;
  el.classList.remove("mm-rows");
  if (list && (yield* tries(large, whole))) return;
  if (!(yield* tries(SIZES, () => named() && left() >= BELOW)) && !(yield* tries(SIZES, () => named() && left() >= 0))) {
    el.classList.add("mm-break");
  }
  if (list && tells && (yield* brief(el, said, list, left))) return;
  if (list) yield* chips(list, left);
  if (!(yield () => left() - (list?.offsetHeight ?? 0) >= LINE)) said.classList.add("mm-none");
  else if (yield () => said.scrollHeight > said.clientHeight + 2) said.classList.add("mm-fade");
}

/** Show an excerpt and chips together, if both fit: the excerpt gets its share of the room (two lines
 *  at least, else one), the chips what they fit of the rest, and the excerpt any room left over. */
function* brief(el: HTMLElement, said: HTMLElement, list: HTMLElement, left: () => number): Generator<() => boolean, boolean, boolean> {
  const excerpt = said.appendChild(Object.assign(document.createElement("p"), { className: "mm-excerpt" }));
  // Its prose, unless it is all code and tables; each block ends as a sentence, since they run on as one
  const prose = [...said.children].filter((c) => !c.matches("pre,table,.mm-excerpt"));
  const ended = (c: Element) => c.textContent!.trim().replace(/(\w)$/, "$1.");
  excerpt.textContent = (prose.length ? prose : [...said.children]).map(ended).join(" ").replace(/\s+/g, " ").slice(0, 900);
  el.classList.add("mm-brief");
  const lines = (n: number) => said.style.setProperty("--n", String(n));
  const rest = () => left() - said.offsetHeight;

  let room = 0;
  yield () => { room = left(); return true; };
  const share = Math.max(2, Math.floor(room * SHARE / LINE));
  for (const n of new Set([share, 2, 1])) {
    lines(n);
    yield* chips(list, rest);
    if (list.hidden) { unchip(list); continue; }
    for (let more = n + 1; more <= LINES; more++) {
      lines(more);
      if (!(yield () => list.offsetHeight <= rest())) { lines(more - 1); break; }
    }
    return true;
  }
  el.classList.remove("mm-brief");
  excerpt.remove();
  return false;
}

/** Show a list's chips again, as they were before any were fitted. */
function unchip(list: HTMLElement) {
  list.querySelector(".mm-more")?.remove();
  for (const li of list.children) (li as HTMLElement).hidden = false;
  list.hidden = false;
}

/** Keep the chips that fit in the room `left`, in order, and count the rest; none when not one fits. */
function* chips(list: HTMLElement, left: () => number): Fitting {
  const fits = () => list.offsetHeight <= left();
  if (yield fits) return;
  const items = [...list.children] as HTMLElement[];
  const more = list.appendChild(Object.assign(document.createElement("li"), { className: "mm-more" }));
  more.textContent = `+${items.length}`;
  for (const li of items) li.hidden = true;
  for (const li of items) {
    li.hidden = false;
    if (!(yield fits)) li.hidden = true;
  }
  const cut = items.filter((li) => li.hidden).length;
  more.textContent = `+${cut}`;
  list.hidden = cut === items.length;
}
