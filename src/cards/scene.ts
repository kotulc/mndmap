/** A scene, after mndsite's cards view: one card open, filling the stage. What it holds are tiles,
 *  each filled with what it says; one holding others is a box of their tiles where there is room, else
 *  names them in chips; a card holding none is its own words, to read. Everything is set at the size it is
 *  read, so nothing is added, dropped or moved while the camera zooms. In the `site` look, as
 *  mndsite's, tiles are all one size, each its name, a line or two and chips. Plain DOM: a scene is
 *  measured as it is built. */
import type { Look } from "../deck";
import type { Box } from "../layout";
import { escape } from "../markdown";
import { head, tile } from "./tiles";
import { words, type Entry, type Tree } from "./tree";


// The room a scene keeps inside its edge, and the most of it the open card's own words take over the
// cards it holds
const PAD = 12;
const TOLD = .4;

// The sizes a tile's name (and all in it, in step) is tried at, largest first: those everything is
// shown at, the most for names alone and beside boxes of smaller tiles, and those it may shrink to
const LARGE = [27, 24, 22, 20, 18, 16.5, 15];
const PLAIN = 22;
const NESTED = 20;
const SIZES = [15, 14, 13, 12, 11, 10];

// The sizes a card's own words are tried at to fill its scene; past the last they scroll
const READ = [34, 30, 26, 23, 20, 17];

// A line of a tile's text, and the room its name should leave below it
const LINE = 20;
const BELOW = 36;

// An excerpt's share of the room under a name, and the most lines of it shown (in the site look,
// with chips under it, and alone)
const SHARE = .4;
const LINES = 40;
const SITE = [2, 12];

// In the site look, cards holding none are laid in rows at most this tall, each at least this wide
const ROW = 170;
const COLUMN = 240;

// A question about what was just set, asked once the whole page is laid out
type Ask = () => boolean;
type Fit<T = void> = Generator<Ask, T, boolean>;


/** `id`'s scene in `box`, added to `host` and fitted. The root's is its tiles alone, on the ground. */
export function scene(host: HTMLElement, of: Tree, id: string, box: Box, look: Look = "presentation"): HTMLElement {
  const entry = of.entries.get(id)!;
  const root = id === of.root;
  const holds = entry.kids.length > 0;
  const [w, h] = root ? [box.w, box.h] : [box.w - 2, box.h - 2];
  const el = document.createElement("section");
  el.className = `mm-scene${root ? " mm-scene-root" : ""}${look === "site" ? " mm-scene-site" : ""}`;
  el.dataset.scene = id;
  if (entry.colour) el.style.setProperty("--mm-id", entry.colour);
  Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  const told = holds && entry.said
    ? `<div class="mm-scene-told mm-words" style="max-height:${Math.round(h * TOLD)}px">${entry.said}</div>` : "";
  el.innerHTML = `<div class="mm-scene-body" style="width:${w}px;height:${h}px"></div>`
    + (root ? "" : `<header class="mm-scene-head" style="width:${w}px">${name(entry, true)}${told}</header>`
      + `<button type="button" class="mm-out" aria-label="Back out">×</button>`);
  host.append(el);

  // Its tiles under its name and words, or its words alone
  const body = el.querySelector<HTMLElement>(".mm-scene-body")!;
  const top = root ? 0 : el.querySelector<HTMLElement>(".mm-scene-head")!.offsetHeight + 8;
  const pad = root ? 0 : PAD;
  if (holds) {
    const site = look === "site";
    // In the site look, a row of cards holding none is no taller than one of mndsite's
    const flat = site && entry.kids.every((k) => !of.entries.get(k)!.kids.length);
    const across = Math.max(1, Math.floor((w - pad * 2) / COLUMN));
    const rows = Math.ceil(entry.kids.length / across);
    const room = h - top - pad;
    const places = tile(of, id, w - pad * 2, flat ? Math.min(room, rows * ROW + (rows - 1) * 10) : room, site);
    body.innerHTML = entry.kids.map((k) => part(of, k, places, { x: -pad, y: -top })).join("");
    fit([...el.querySelectorAll<HTMLElement>(".mm-cell")], el.querySelector(".mm-group") ? NESTED : LARGE[0]!, site);
  } else {
    body.innerHTML = `<div class="mm-read" style="top:${top}px"><div class="mm-words">${entry.said}</div></div>`;
    const read = body.querySelector<HTMLElement>(".mm-read")!;
    for (const size of READ) {
      read.style.fontSize = `${size}px`;
      if (read.scrollHeight <= read.clientHeight) break;
    }
  }
  return el;
}


/** Where `id`, or the nearest card holding it, is drawn in a scene, from the scene's corner: its tile,
 *  box or chip, never a chip that did not fit. */
export function spot(el: HTMLElement, of: Tree, id: string): { el: HTMLElement; box: Box } | null {
  for (let at: string | undefined = id; at; at = of.entries.get(at)!.parent) {
    const hit = [...el.querySelectorAll<HTMLElement>(`[data-card="${CSS.escape(at)}"]`)].find((e) => e.offsetWidth);
    if (!hit) continue;
    const box = { x: el.clientLeft, y: el.clientTop, w: hit.offsetWidth, h: hit.offsetHeight };
    for (let n: HTMLElement | null = hit; n && !n.classList.contains("mm-scene-body"); n = n.offsetParent as HTMLElement | null) {
      box.x += n.offsetLeft + (n === hit ? 0 : n.clientLeft);
      box.y += n.offsetTop + (n === hit ? 0 : n.clientTop);
    }
    return { el: hit, box };
  }
  return null;
}


/** A card as a tile, or as a box of its own cards' tiles when they were laid; placed from `from`, its
 *  holder's corner. */
function part(of: Tree, id: string, places: Map<string, Box>, from: { x: number; y: number }): string {
  const entry = of.entries.get(id)!;
  const b = places.get(id)!;
  const style = `${entry.colour ? `--mm-id:${entry.colour};` : ""}left:${b.x - from.x}px;top:${b.y - from.y}px;width:${b.w}px;height:${b.h}px`;
  const target = `data-card="${escape(id)}" tabindex="0" role="button" aria-label="${escape(entry.title)}" style="${style}"`;
  if (entry.kids.length && places.has(entry.kids[0]!)) {
    // A box's cards are placed inside its border
    const inner = { x: b.x + 1, y: b.y + 2 };
    const said = entry.said && `<p class="mm-group-said" style="--n:${head(of, id, b.w).lines}">${words(entry)}</p>`;
    return `<div class="mm-group" ${target}>${name(entry, true)}${said}${entry.kids.map((k) => part(of, k, places, inner)).join("")}</div>`;
  }
  const chips = entry.kids.map((k) => `<li data-card="${escape(k)}">${escape(of.entries.get(k)!.title)}</li>`).join("");
  return `<div class="mm-cell" ${target}>${name(entry, false)}<div class="mm-said mm-words">${entry.said}</div>`
    + `${chips ? `<ul class="mm-chips">${chips}</ul>` : ""}</div>`;
}


/** A card's name and, when `told`, how much it holds. A name may break after the joints of an
 *  identifier (`test_sort_array`, `a/b.js`). */
function name(entry: Entry, told: boolean): string {
  const broken = entry.title.split(/(?<=[_/.]|\w\()/).map(escape).join("<wbr>");
  return `<div class="mm-card-name"><span class="mm-card-title">${broken}</span>`
    + `${told && entry.tally ? `<span class="mm-tally">${entry.tally}</span>` : ""}</div>`;
}


/** Fit every tile in step, its name at most `most` large, so the page is laid out once a step, not once a tile: each tile's fitting
 *  asks whether what it set fits, and is told once every tile has asked. */
function fit(tiles: HTMLElement[], most: number, site: boolean) {
  let live = tiles.map((el) => ({ run: site ? sited(el) : settle(el, most), ask: (() => true) as Ask }));
  let told = live.map(() => true);
  while (live.length) {
    live = live.filter((f, i) => {
      const next = f.run.next(told[i]!);
      if (!next.done) f.ask = next.value;
      return !next.done;
    });
    told = live.map((f) => f.ask());
  }
}


/** Fit a tile's contents: all of them, at the largest size they fit whole. When they don't at any, its
 *  name at the largest size that fits whole and leaves room for a line, then an excerpt of its text and
 *  as many chips as fit, the rest counted; without chips, its text, fading where it ends. */
function* settle(el: HTMLElement, most: number): Fit {
  const name = el.querySelector<HTMLElement>(".mm-card-name")!;
  const title = name.querySelector<HTMLElement>(".mm-card-title")!;
  const said = el.querySelector<HTMLElement>(".mm-said")!;
  const list = el.querySelector<HTMLElement>(".mm-chips");
  const tells = !!said.textContent!.trim() || !!said.querySelector("img,svg");
  if (!tells) said.classList.add("mm-none");

  const named = () => name.scrollWidth <= name.clientWidth && title.scrollWidth <= title.clientWidth;
  const left = () => el.clientHeight - name.offsetTop - name.offsetHeight;
  const whole = () => named() && said.scrollHeight <= said.clientHeight + 1
    && left() >= (tells ? said.offsetHeight : 0) + (list?.offsetHeight ?? 0);
  const tries = function* (sizes: number[], fits: Ask): Fit<boolean> {
    for (const size of sizes) {
      el.style.setProperty("--z", String(size / SIZES[0]!));
      el.classList.toggle("mm-small", size < 13);
      if (yield fits) return true;
    }
    return false;
  };

  // A tile of names alone keeps near the others' size
  const large = LARGE.filter((size) => size <= (tells ? most : Math.min(most, PLAIN)));
  if (yield* tries(large, whole)) return;
  if (!(yield* tries(SIZES, () => named() && left() >= BELOW)) && !(yield* tries(SIZES, () => named() && left() >= 0))) {
    el.classList.add("mm-break");
  }
  if (list && tells && (yield* brief(el, said, list, left))) return;
  if (list) yield* chips(list, left);
  if (!(yield () => left() - (list?.offsetHeight ?? 0) >= LINE)) said.classList.add("mm-none");
  else if (yield () => said.scrollHeight > said.clientHeight + 2) said.classList.add("mm-fade");
}


/** Fit a tile as mndsite's: its name at its plain size (smaller only when it does not fit), a line or
 *  two of its text, then as many chips as fit, the rest counted. */
function* sited(el: HTMLElement): Fit {
  const name = el.querySelector<HTMLElement>(".mm-card-name")!;
  const title = name.querySelector<HTMLElement>(".mm-card-title")!;
  const said = el.querySelector<HTMLElement>(".mm-said")!;
  const list = el.querySelector<HTMLElement>(".mm-chips");
  const left = () => el.clientHeight - name.offsetTop - name.offsetHeight;
  const named = () => name.scrollWidth <= name.clientWidth && title.scrollWidth <= title.clientWidth && left() >= BELOW;
  let fits = false;
  for (const size of SIZES.slice(0, 3)) {
    el.style.setProperty("--z", String(size / SIZES[0]!));
    if ((fits = yield named)) break;
  }
  if (!fits) el.classList.add("mm-break");

  // Its text cut to a few lines (fewer where it does not fit; more, to fill a tile without chips),
  // then its chips under it
  if (excerpt(el, said)) {
    for (let n = SITE[list ? 0 : 1]!; n >= 0; n--) {
      said.style.setProperty("--n", String(n));
      if (!n) said.classList.add("mm-none");
      if (!n || (yield () => said.offsetHeight <= left() - (list ? 0 : BELOW / 2))) break;
    }
  } else said.classList.add("mm-none");
  if (list) yield* chips(list, () => left() - said.offsetHeight);
}


/** Give a tile an excerpt of its text, shown in place of it; none when it says nothing. */
function excerpt(el: HTMLElement, said: HTMLElement): boolean {
  // Its prose, unless it is all code and tables; each block ends as a sentence, since they run on as one
  const all = [...said.children];
  const prose = all.filter((c) => !c.matches("pre,table"));
  const text = (prose.length ? prose : all).map((c) => c.textContent!.trim().replace(/(\w)$/, "$1."))
    .join(" ").replace(/\s+/g, " ").slice(0, 900);
  if (!text) return false;
  said.appendChild(Object.assign(document.createElement("p"), { className: "mm-excerpt", textContent: text }));
  el.classList.add("mm-brief");
  return true;
}


/** Show an excerpt and chips together, if both fit: the excerpt gets its share of the room (two lines
 *  at least, else one), the chips what they fit of the rest, and the excerpt any room left. */
function* brief(el: HTMLElement, said: HTMLElement, list: HTMLElement, left: () => number): Fit<boolean> {
  if (!excerpt(el, said)) return false;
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
  said.querySelector(".mm-excerpt")!.remove();
  return false;
}


/** Show a list's chips again, as they were before any were fitted. */
function unchip(list: HTMLElement) {
  list.querySelector(".mm-more")?.remove();
  for (const li of [...list.children] as HTMLElement[]) li.hidden = false;
  list.hidden = false;
}


/** Keep the chips that fit in the room `left`, in order, and count the rest; none when not one fits. */
function* chips(list: HTMLElement, left: () => number): Fit {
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
