/** A scene, after mndsite's cards view: one card open, filling the stage. What it holds are tiles,
 *  each filled with what it says; one holding others is a box of their tiles where there is room, else
 *  names them in chips; a card holding none is its own words, to read. Everything is set at the size it is
 *  read, so nothing is added, dropped or moved while the camera zooms. Plain DOM: a scene is measured
 *  as it is built. */
import type { Box } from "../layout";
import { drawn, GRID, status_icon } from "../glyphs";
import { escape } from "../markdown";
import { arrows, ASKED, in_rows, passed, times } from "./arrange";
import { TYPE, type Rows } from "./matrix";
import { head, tile } from "./tiles";
import { named, words, type Entry, type Tree } from "./tree";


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

// An excerpt's share of the room under a name, and the most lines of it shown
const SHARE = .4;
const LINES = 40;

// A question about what was just set, asked once the whole page is laid out
type Ask = () => boolean;
type Fit<T = void> = Generator<Ask, T, boolean>;


/** `id`'s scene in `box`, added to `host` and fitted. The root's is its tiles alone, on the ground. */
export function scene(host: HTMLElement, of: Tree, id: string, box: Box): HTMLElement {
  const entry = of.entries.get(id)!;
  const root = id === of.root;
  const holds = entry.kids.length > 0;
  const [w, h] = root ? [box.w, box.h] : [box.w - 2, box.h - 2];
  const el = document.createElement("section");
  const visual = root ? of.visual : undefined;
  el.className = `mm-scene${root ? " mm-scene-root" : ""}${visual ? ` mm-as-${visual}` : ""}`;
  el.dataset.scene = id;
  if (entry.colour) el.style.setProperty("--mm-id", entry.colour);
  Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
  const told = holds && entry.said
    ? `<div class="mm-scene-told mm-words" style="max-height:${Math.round(h * TOLD)}px">${entry.said}</div>` : "";
  el.innerHTML = `<div class="mm-scene-body" style="width:${w}px;height:${h}px"></div>`
    + (root ? "" : `<header class="mm-scene-head" style="width:${w}px">${name(entry, true)}${told}${entry.tags ? `<ul class="mm-chips mm-scene-tags">${tags(entry)}</ul>` : ""}</header>`
      + `<button type="button" class="mm-out" aria-label="Back out">×</button>`);
  host.append(el);

  // Its own words, where they don't all fit, end on a whole line, fading (and scroll)
  const own = el.querySelector<HTMLElement>(".mm-scene-told");
  const cut = own ? shown(own) : -1;
  if (own && cut >= 0) {
    own.style.maxHeight = `${cut}px`;
    own.classList.add("mm-fade");
  }

  // Its tiles under its name and words, or its words alone
  const body = el.querySelector<HTMLElement>(".mm-scene-body")!;
  const top = root ? 0 : el.querySelector<HTMLElement>(".mm-scene-head")!.offsetHeight + 8;
  const pad = root ? 0 : PAD;
  const lined = visual ? in_rows(of, w, h) : undefined;
  if (lined) el.style.setProperty("--scale", String(lined.scale));
  if (holds) {
    const places = tile(of, id, w - pad * 2, h - top - pad);
    body.innerHTML = entry.kids.map((k, i) => places.has(k) ? part(of, k, places, { x: -pad, y: -top }, visual === "steps" || visual === "cycle" ? i + 1 : undefined, lined) : "").join("")
      + (visual === "steps" || visual === "cycle" || visual === "profile" ? arrows(visual === "profile" ? passed(of) : entry.kids, places, visual === "cycle").map((a) => `<i class="mm-next" style="left:${a.x}px;top:${a.y}px;--turn:${a.turn}deg"></i>`).join("") : "")
      + (visual === "timeline" ? dated(of, entry.kids, places) : "") + (of.axes && visual === "matrix" ? asked(of.axes) : "");
    // A chip in an answer is as large as its place was made for
    const cells = [...el.querySelectorAll<HTMLElement>(".mm-cell:not(.mm-chip-in)")];
    fit(cells, lined ? TYPE.name * lined.scale : el.querySelector(".mm-group") ? NESTED : LARGE[0]!, lined && [TYPE.name * lined.scale]);
    // Arranged cards are of one rank, so of one size: the smallest any was fitted at
    if (visual) for (const same of [cells.filter((c) => !c.closest(".mm-group")), cells.filter((c) => c.closest(".mm-group"))]) {
      const z = Math.min(...same.map((c) => Number(c.style.getPropertyValue("--z")) || 1));
      for (const c of same) c.style.setProperty("--z", String(z));
    }
    // Chips are one size across the scene: the smallest any tile's were fitted at
    const sizes = cells.filter((c) => c.querySelector(".mm-chips:not([hidden])")).map((c) => Number(c.style.getPropertyValue("--z")) || 1);
    if (sizes.length) body.style.setProperty("--chip", String(Math.min(...sizes)));
  } else {
    body.innerHTML = `<div class="mm-read" style="top:${top}px"><div class="mm-words">${entry.picture ? shot(entry) : ""}${entry.said}</div></div>`;
    const read = body.querySelector<HTMLElement>(".mm-read")!;
    for (const size of READ) {
      read.style.fontSize = `${size}px`;
      if (read.scrollHeight <= read.clientHeight) break;
    }
  }
  return el;
}


const shot = ({ picture }: Entry) => `<img class="mm-shot" src="${escape(picture!.src)}" alt="${escape(picture!.alt)}">`;


/** A timeline's line, its marks and times. */
function dated(of: Tree, ids: string[], places: Map<string, Box>): string {
  const { line, marks } = times(ids, places);
  return `<i class="mm-time-line" style="left:${line.x}px;top:${line.y}px;width:${line.w}px;height:${line.h}px"></i>` + marks.map(({ x, y, at }, i) => {
    const { when = "", colour } = of.entries.get(ids[i]!)!;
    return `<i class="mm-time-mark" style="left:${x}px;top:${y}px${colour ? `;--mm-id:${colour}` : ""}"></i><span class="mm-time" style="left:${at.x}px;top:${at.y}px;width:${at.w}px">${escape(when)}</span>`;
  }).join("");
}


/** What a matrix asks, along its foot and up its left. */
function asked({ across, up }: NonNullable<Tree["axes"]>): string {
  const ends = ([a, b]: [string, string]) => `<span>${escape(a)}</span><i></i><span>${escape(b)}</span>`;
  return `<div class="mm-axis" style="left:${ASKED}px">${ends(across)}</div><div class="mm-axis mm-axis-up" style="bottom:${ASKED}px">${ends(up)}</div>`;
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
function part(of: Tree, id: string, places: Map<string, Box>, from: { x: number; y: number }, step?: number, lined?: Rows): string {
  const entry = of.entries.get(id)!;
  const b = places.get(id)!;
  const style = `${entry.colour ? `--mm-id:${entry.colour};` : ""}left:${b.x - from.x}px;top:${b.y - from.y}px;width:${b.w}px;height:${b.h}px`;
  const target = `data-card="${escape(id)}" tabindex="0" role="button" aria-label="${escape(entry.title)}" style="${style}"`;
  // In rows: a chip in an answer, its name and what there is room to say, and the answer round its chips
  if (lined?.lines.has(id)) return `<div class="mm-cell mm-chip-in" ${target}>${name(entry, false)}${lined.lines.get(id) && entry.said ? `<p style="--n:${lined.lines.get(id)}">${words(entry)}</p>` : ""}</div>`;
  if (lined && entry.kids.length && lined.lines.has(entry.kids[0]!)) return `<div class="mm-group mm-answer" ${target}>${name(entry, false)}${entry.kids.map((k) => part(of, k, places, { x: b.x + 3, y: b.y + 1 }, undefined, lined)).join("")}</div>`;
  if (entry.kids.length && places.has(entry.kids[0]!)) {
    // A box's cards are placed inside its border
    const inner = { x: b.x + 1, y: b.y + 2 };
    const said = entry.said && `<p class="mm-group-said" style="--n:${head(of, id, b.w).lines}">${words(entry)}</p>`;
    return `<div class="mm-group${entry.plain ? " mm-plain" : ""}" ${entry.plain ? `style="${style}"` : target}>${name(entry, true, step)}${said}${entry.kids.map((k) => part(of, k, places, inner, undefined, lined)).join("")}</div>`;
  }
  // Its parts, to open, then its tags; what it says of itself is inside it
  const chips = named(of, entry).map((k) => `<li data-card="${escape(k.id)}">${escape(k.title)}</li>`).join("") + tags(entry);
  return `<div class="mm-cell${entry.picture && b.h > 150 ? " mm-shown" : ""}${!entry.said && !chips ? " mm-bare" : ""}${lined && !entry.said && !chips ? " mm-blank" : ""}" ${target}>${entry.picture && b.h > 150 ? shot(entry) : ""}${name(entry, false, step)}<div class="mm-said mm-words">${entry.said}</div>`
    + `${chips ? `<ul class="mm-chips">${chips}</ul>` : ""}</div>`;
}


/** A card's tags, as chips that open nothing. */
function tags({ tags = [] }: Entry): string {
  return tags.map((t) => `<li class="mm-tag"${t.colour ? ` style="--mm-id:${t.colour}"` : ""}>${escape(t.name)}</li>`).join("");
}


const glyph = (path: string, name: string, title?: string) => `<svg class="${name}" viewBox="0 0 ${GRID} ${GRID}" ${title ? `role="img" aria-label="${title}"><title>${title}</title>` : "aria-hidden=\"true\">"}${drawn(path)}</svg>`;

/** A card's name over its status and kind, its icon at the right, as mndflow's cards wear theirs; and, when `told`, how much it holds. A name may break after the joints of an
 *  identifier (`test_sort_array`, `a/b.js`). */
function name(entry: Entry, told: boolean, step?: number): string {
  const broken = entry.title.split(/(?<=[_/.]|\w\()/).map(escape).join("<wbr>");
  const mark = entry.kind || entry.status ? `<span class="mm-card-mark">${entry.status ? glyph(status_icon(entry.status), "mm-status", entry.status) : ""}${entry.kind ? `<span>${escape(entry.kind)}</span>` : ""}</span>` : "";
  return `<div class="mm-card-name">${step ? `<span class="mm-step">${step}</span>` : ""}<span class="mm-card-names"><span class="mm-card-title">${broken}</span>${mark}</span>`
    + `${told && entry.tally ? `<span class="mm-tally">${entry.tally}</span>` : ""}${entry.icon ? glyph(entry.icon, "mm-card-icon") : ""}</div>`;
}


/** Fit every tile in step, its name at most `most` large, so the page is laid out once a step, not once a tile: each tile's fitting
 *  asks whether what it set fits, and is told once every tile has asked. */
function fit(tiles: HTMLElement[], most: number, first = LARGE) {
  let live = tiles.map((el) => ({ run: settle(el, most, first), ask: (() => true) as Ask }));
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
function* settle(el: HTMLElement, most: number, first: number[]): Fit {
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
  const large = first.filter((size) => size <= (tells ? most : Math.min(most, PLAIN)));
  if (yield* tries(large, whole)) return;
  if (!(yield* tries(SIZES, () => named() && left() >= BELOW)) && !(yield* tries(SIZES, () => named() && left() >= 0))) {
    el.classList.add("mm-break");
  }
  if (list && tells && (yield* brief(el, said, list, left))) return;
  if (list) yield* chips(list, left);
  let cut = 0;
  if (!(yield () => left() - (list?.offsetHeight ?? 0) >= LINE)) said.classList.add("mm-none");
  else if (yield () => (cut = shown(said)) >= 0) {
    said.style.maxHeight = `${cut}px`;
    said.classList.add("mm-fade");
  }
}


/** How much of a block's text shows in whole lines, from its top; less than none when it all shows. */
function shown(said: HTMLElement): number {
  if (said.scrollHeight <= said.clientHeight + 2) return -1;
  const box = said.getBoundingClientRect();
  const scale = box.height / said.offsetHeight || 1;
  const range = document.createRange();
  range.selectNodeContents(said);
  // Each line's foot, with the leading under its glyphs
  const lead = parseFloat(getComputedStyle(said).lineHeight) * scale;
  const ends = [...range.getClientRects()].map((r) => r.bottom + Math.max(0, (lead - r.height) / 2))
    .filter((b) => b <= box.top + said.clientHeight * scale + .5);
  return Math.ceil((Math.max(box.top, ...ends) - box.top) / scale);
}


/** Show an excerpt and chips together, if both fit: the excerpt gets its share of the room (two lines
 *  at least, else one), the chips what they fit of the rest, and the excerpt any room left. */
function* brief(el: HTMLElement, said: HTMLElement, list: HTMLElement, left: () => number): Fit<boolean> {
  // Its prose, unless it is all code and tables; each block ends as a sentence, since they run on as one
  const all = [...said.children];
  const prose = all.filter((c) => !c.matches("pre,table"));
  const excerpt = said.appendChild(Object.assign(document.createElement("p"), { className: "mm-excerpt" }));
  excerpt.textContent = (prose.length ? prose : all).map((c) => c.textContent!.trim().replace(/(\w)$/, "$1."))
    .join(" ").replace(/\s+/g, " ").slice(0, 900);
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
