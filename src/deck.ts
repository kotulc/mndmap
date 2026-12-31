/** A deck read from its YAML file and checked (docs/configure/format.md): slides, each a drawing of nodes and
 *  edges (its own, or drawn from the deck's) and the builds that reveal it. Every problem found is
 *  reported at once, by its place. */
import { STATUS_ICON, type Status } from "@mnd/glyphs";
import { load } from "js-yaml";
import { VISUALS, type Visual } from "./cards/arrange";
import { lined } from "./cards/matrix";
import { safe, slug } from "./markdown";
import { icon_of } from "../vendor/mnd-cards";
import { noted, read_figure, type Figure } from "./figure";
import { items as plotted, read_plot, type Plot } from "./plot/data";


/** `role`: its key in mndflow's vocabulary (`@mnd/glyphs`), giving its shape and default icon; `kind`:
 *  the word it shows; `icon`: a vocabulary icon in place of the role's; `colour`: its identity (1–8, the theme's), or `hue`: its colour's hue (0–360);
 *  `status`: where its work stands (done, active, blocked, planned), an icon beside its kind;
 *  `parent`: the node holding it; `body`: Markdown under the label, making it a card of text; `w`,
 *  `h`: its size, given (as a generated deck gives it) in place of the one estimated from its text;
 *  `size`: its label's size in px; `portrait`: its place and size on an upright stage, for a drawing
 *  given twice (every node then gives one); `end`: what goes into the drawing or comes out of it, drawn
 *  before or after all the rest; `holds`: what is inside it and not drawn, as small cards in its own; `deck`: it has a
 *  presentation, so it stands before two more slides. */
export type Node = {
  id: string; label: string; body: string; role: string; kind: string; icon?: string; colour?: number; hue?: number; status?: Status;
  parent?: string; end?: "in" | "out"; holds?: Tagged[]; deck?: boolean;
  /** On a slide of cards: its tags, as chips; `facet`, one of the things its holder says, not a part of it;
   *  `unsaid`, a part its holder's face does not name; `alien`, of no card shown, so without its holder's colour;
   *  `plain`, a heading over the cards it holds, with no edge of its own. */
  tags?: Tagged[]; facet?: boolean; unsaid?: boolean; plain?: boolean; alien?: boolean;
  at?: [number, number]; w?: number; h?: number; size?: number; portrait?: Pick<Node, "at" | "w" | "h">;
};
export type Tagged = { name: string; colour?: number; hue?: number };


/** `type`: its relation's name; `heads`: the shapes at its start and end (vocabulary names, `none`);
 *  `dash`: dashed or dotted; `flow`: a dataflow, a datum travels it when its build plays; `points`: its line, given end to end (with its nodes' `at`), and
 *  `label_at` its label's place. */
export type Edge = {
  id: string; from: string; to: string; label: string; type: string; heads: [string, string]; dash?: Dash; colour?: number; hue?: number; flow?: boolean;
  points?: [number, number][]; label_at?: [number, number]; portrait?: Pick<Edge, "points" | "label_at">;
};
export type Dash = "dashed" | "dotted";
/** `transition`: how what a build shows comes in (the slide's, else the deck's, when not its own). */
export type Build = { show: string[]; mark: string[]; focus: string[]; text: string; transition?: Transition };
/** How a slide, or what a step shows, comes in: `morph`, a drawing's shared items gliding to their
 *  new places and the rest fading (a step's, and any other slide's, as `fade`); `fade`; `shift`, in
 *  from the side the deck moves; `zoom`, growing in; `none`, at once. */
export type Transition = "morph" | "fade" | "shift" | "zoom" | "none";
const TRANSITIONS: Transition[] = ["morph", "fade", "shift", "zoom", "none"];
/** How a drawing is laid out: in layers, its direction given or (`auto`) right on a wide stage and down
 *  on an upright one; or as cards, each opening into those it holds: `cards`, tiled to fill the stage,
 *  or one of the visuals (`cards/arrange.ts`); or not from nodes at all: a `plot` of a table's numbers, or a
 *  `figure`, a picture with notes on it. */
export type Layout = "right" | "down" | "auto" | "cards" | Visual | "plot" | "figure";

/** Whether a slide laid out so is a slide of cards. */
export const carded = (layout: unknown): layout is "cards" | Visual => layout === "cards" || VISUALS.includes(layout as Visual);

/** Nodes and edges, and how they are laid out when not given. `snug`: in whichever order of layers fills a
 *  stage best, for a drawing whose lines run in circles, as a system's do. */
export type Sketch = { layout: Layout; nodes: Node[]; edges: Edge[]; snug?: boolean };

/** Which cards take an identity hue in turn: each top-level `group` (what it holds wears it), each
 *  `card` among those beside it, or `none`. */
export type Hues = "group" | "card" | "none";
const HUING: Hues[] = ["group", "card", "none"];

/** A slide's sketch holds what it draws; `use` when part of it is drawn from the deck's drawing;
 *  `body`, Markdown, is its content beside the drawing, or in place of one. */
/** `plot`, `figure`: what a slide laid out so shows; its nodes are then the plot's series and rows, or the
 *  figure's notes, for builds to name. */
/** `focus`: what the camera fits as the slide opens, and for builds naming no focus of their own.
 *  `link`: where to read more, offered under its line. `live`: the system it is a drawing of, to move around in: MndFlow's
 *  reader, and the place in it (`cards/live.ts`). */
export type Slide = Sketch & {
  plot?: Plot; figure?: Figure; link?: Link; live?: { reader: string; at: string };
  /** The rows of a matrix, by name. */
  rows?: string[];
  /** What a matrix asks: the two ends across, and from low to high. */
  axes?: { across: [string, string]; up: [string, string] };
  title: string; text: string; body: string; use: boolean; builds: Build[]; focus: string[]; hues: Hues; transition: Transition;
};
export type Link = { title: string; url: string };
/** Seconds between builds while playing, when a deck does not say: slow enough to follow. */
const PACE = 1.6;

/** `reads`: the pace is ours, so what has more to read is held longer. `legend`: what the deck's colours and statuses mean, a row each (a name, and its `colour`, `hue` or
 *  `status`). `cover`: a picture's address, for its first slide and wherever it shows closed. */
export type Deck = { title: string; cover?: string; pace: number; reads?: true; drawing: Sketch; slides: Slide[]; legend: Row[]; transition: Transition };
export type Row = { name: string; colour?: number; hue?: number; status?: Status };
const STATUSES = Object.keys(STATUS_ICON) as Status[];

// The shapes decks named before the vocabulary (`kind`), as a role and icon
const SHAPES: Record<string, { role: string; icon?: string }> = {
  box: { role: "block" }, file: { role: "block", icon: "content_text" }, actor: { role: "actor" }, note: { role: "note" },
};
const HEADS: [string, string] = ["none", "arrow"];

// What a file holds before it is checked
type Raw = Record<string, unknown>;


/** A deck that does not read, and every problem found, each by its place (`slides[0].title`). */
export class DeckError extends Error {
  constructor(readonly problems: string[]) {
    super(problems.join("\n"));
    this.name = "DeckError";
  }
}


/** The deck a YAML text describes; throws a DeckError listing every problem found. */
export function read(text: string): Deck {
  let parsed: unknown;
  try {
    parsed = load(text);
  } catch (e) {
    throw new DeckError([`yaml: ${(e as Error).message.split("\n")[0]}`]);
  }
  return check(parsed);
}


/** The deck a parsed value describes (a YAML deck's, or the one a page gives: `src/page.ts`);
 *  throws a DeckError listing every problem found. */
export function check(parsed: unknown): Deck {
  const problems: string[] = [];
  const raw = object(parsed);
  const drawing = sketch(raw, "drawing", problems);
  const style = {
    hues: one(raw.hues, HUING, "hues", problems) ?? "group", transition: one(raw.transition, TRANSITIONS, "transition", problems) ?? "shift",
  };
  // As a page of mndsite's gives it: an address, or `{ url, alt }`
  const cover = typeof raw.cover === "string" ? raw.cover : object(raw.cover).url;
  if (raw.cover !== undefined && (typeof cover !== "string" || !cover.trim())) problems.push("cover: a picture's address");
  const deck: Deck = {
    title: string(raw.title, "title", problems, true),
    ...(typeof cover === "string" && { cover: cover.trim() }),
    pace: typeof raw.pace === "number" && raw.pace >= 0 ? raw.pace : PACE, ...(typeof raw.pace !== "number" && { reads: true as const }),
    transition: style.transition,
    drawing,
    slides: list(raw.slides).map((s, i) => slide(object(s), drawing, style, `slides[${i}]`, problems)),
    legend: list(raw.legend).map((r, i) => {
      const row = object(r);
      const at = `legend[${i}]`;
      const name = string(row.name, `${at}.name`, problems, true);
      if (row.status === undefined) return { name, ...paint(row, at, problems, true) };
      if (row.colour !== undefined || row.hue !== undefined) problems.push(`${at}: a status or a colour, not both`);
      return { name, ...status(row, at, problems) };
    }),
  };
  if (!deck.slides.length) problems.push("slides: a deck needs at least one slide");
  // A legend explains every status the deck shows
  const told = new Set(deck.legend.map((r) => r.status));
  const shown = [deck.drawing, ...deck.slides].flatMap((s) => s.nodes.map((n) => n.status));
  if (deck.legend.length) for (const st of new Set(shown)) if (st && !told.has(st)) problems.push(`legend: no row for status "${st}"`);
  if (problems.length) throw new DeckError(problems);
  return deck;
}


/** One slide, its ids checked: builds naming its items; nodes it uses naming the deck's, and its
 *  own nodes given beside them. */
function slide(given: Raw, deck: Sketch, style: Pick<Slide, "hues" | "transition">, at: string, problems: string[]): Slide {
  const plot = given.layout === "plot" ? read_plot(given, at, problems) : undefined;
  const figure = given.layout === "figure" ? read_figure(given, at, problems) : undefined;
  const shown = plot ? plotted(plot) : figure?.notes.map((n) => ({ id: n.id, label: n.label, kind: "note" }));
  // A picture alone has no notes: an item stands for it, so the slide draws something
  const raw = shown ? { ...given, nodes: shown.length ? shown : [{ id: "picture", label: "" }], edges: [] } : given;
  const use = raw.use !== undefined;
  const named = raw.use === "all" ? [] : list(raw.use).map(String);
  const used = raw.use === "all" ? deck.nodes : deck.nodes.filter((n) => named.includes(n.id));
  for (const id of named) if (!deck.nodes.some((n) => n.id === id)) problems.push(`${at}.use: the deck's drawing has no node "${id}"`);
  const own = sketch(raw, at, problems, use ? used : undefined);
  const rows = own.layout === "matrix" && raw.rows !== undefined ? list(raw.rows).map(String) : undefined;
  if (own.layout === "compare" || rows) own.nodes = lined(own.nodes, rows);
  if (use && own.nodes.some((n) => !n.at)) problems.push(`${at}: a node added to the deck's drawing needs \`at\``);

  if (use && carded(own.layout)) problems.push(`${at}: a slide of cards holds its own nodes, not the deck's (\`use\`)`);

  // The deck's edges come along between the nodes used
  const kept = new Set(used.map((n) => n.id));
  const nodes = [...used, ...own.nodes];
  const edges = [...deck.edges.filter((e) => kept.has(e.from) && kept.has(e.to)), ...own.edges];
  const items = new Set([...nodes, ...edges].map((item) => item.id));
  const transition = one(raw.transition, TRANSITIONS, `${at}.transition`, problems) ?? style.transition;
  const builds = list(raw.builds).map((b, i) => {
    const build = object(b);
    const ids = (k: string) => list(build[k]).map(String);
    return {
      show: ids("show"), mark: ids("mark"), focus: ids("focus"),
      // A note says its own text when its build says nothing
      text: string(build.text, "", problems) || (figure?.notes ?? []).filter((n) => [...ids("show"), ...ids("mark")].includes(n.id)).map((n) => n.text).join(" "),
      transition: one(build.transition, TRANSITIONS, `${at}.builds[${i}].transition`, problems) ?? transition,
    };
  });
  const ends = (v: unknown): [string, string] | undefined => list(v).length === 2 ? list(v).map(String) as [string, string] : undefined;
  const [across, up] = [ends(object(raw.axes).across), ends(object(raw.axes).up)];
  const axes = across && up ? { across, up } : undefined;
  if (rows) {
    if (raw.axes !== undefined) problems.push(`${at}: a matrix has \`rows\`, or \`axes\` for four parts, not both`);
    if (!rows.length) problems.push(`${at}.rows: a list of what each column answers`);
    for (const r of rows) if (!own.nodes.some((n) => n.parent && slug(n.label) === slug(r) && (n.body || own.nodes.some((k) => k.parent === n.id)))) problems.push(`${at}.rows: no column says "${r}"`);
  } else if (own.layout === "matrix") {
    if (raw.axes !== undefined && !axes) problems.push(`${at}.axes: two ends for each, such as { across: [Easy, Hard], up: [Low value, High value] }`);
    const n = own.nodes.filter((x) => !x.parent).length;
    if (n !== 4) problems.push(`${at}: a matrix has four cards, read across and then down; this has ${n}`);
  }
  const { title, url } = object(raw.link);
  const link = typeof title === "string" && typeof url === "string" && safe(url) ? { title, url } : undefined;
  if (raw.link !== undefined && !link) problems.push(`${at}.link: a title and a url`);
  const focus = list(raw.focus).map(String);
  for (const id of focus) if (!items.has(id)) problems.push(`${at}.focus: no item "${id}"`);
  builds.forEach((b, i) => {
    for (const id of [...b.show, ...b.mark, ...b.focus]) if (!items.has(id)) problems.push(`${at}.builds[${i}]: no item "${id}"`);
  });

  return {
    title: string(raw.title, `${at}.title`, problems, true), text: string(raw.text, "", problems),
    body: [string(raw.body, "", problems), figure ? noted(figure) : ""].filter(Boolean).join("\n\n"),
    ...(plot && { plot }), ...(figure && { figure }), ...(link && { link }), ...(axes && { axes }), ...(rows && { rows }), layout: own.layout, ...(own.snug && { snug: true }), use, nodes, edges, builds, focus,
    hues: one(raw.hues, HUING, `${at}.hues`, problems) ?? style.hues, transition,
  };
}


/** The nodes and edges `raw` holds, checked: ids unique, edges between its nodes (or `beside` ones,
 *  those it adds to), and when it adds to none, `at` on every node or on none. */
function sketch(raw: Raw, at: string, problems: string[], beside?: Node[]): Sketch {
  const nodes = list(raw.nodes).map((n, i) => {
    const node = object(n);
    const id = string(node.id, `${at}.nodes[${i}].id`, problems, true);
    // A role, else an older deck's shape (`kind: file`) as one; `kind` is then only a word to show
    const shape = node.role === undefined ? SHAPES[String(node.kind)] : undefined;
    const role = string(node.role, "", problems) || shape?.role || "block";
    const kind = shape ? "" : string(node.kind, "", problems);
    const worn = string(node.icon, "", problems);
    // By the word people use for it, else its own name
    const icon = icon_of(worn) ?? (worn || shape?.icon);
    const parent = string(node.parent, "", problems);
    const place = pair(node.at);
    const size = (k: "w" | "h" | "size", from = node) => typeof from[k] === "number" && from[k] > 0 ? { [k]: from[k] as number } : {};
    const up = node.portrait === undefined ? undefined : object(node.portrait);
    const upright = up && { ...(pair(up.at) && { at: pair(up.at) }), ...size("w", up), ...size("h", up) };
    return {
      id, label: node.label === undefined ? id : string(node.label, "", problems), body: string(node.body, "", problems), role, kind,
      ...(icon && { icon }), ...paint(node, `${at}.nodes[${i}]`, problems), ...status(node, `${at}.nodes[${i}]`, problems), ...(parent && { parent }), ...(node.end === "in" || node.end === "out" ? { end: node.end as "in" | "out" } : {}), ...tagged(node), ...(node.deck === true && { deck: true }), ...(node.facet === true && { facet: true }), ...(node.unsaid === true && { unsaid: true }), ...(node.plain === true && { plain: true }), ...(node.alien === true && { alien: true }), ...(place && { at: place }), ...size("w"), ...size("h"),
      ...size("size"), ...(upright && { portrait: upright }),
    };
  });
  const pairs = new Set<string>();
  const edges = list(raw.edges).map((e, i) => {
    const edge = object(e);
    const [from, to] = ["from", "to"].map((k) => string(edge[k], `${at}.edges[${i}].${k}`, problems, true)) as [string, string];
    const label = string(edge.label, "", problems);
    // Its id: as given, else its ends, else (a pair drawn again) its ends and label
    const id = string(edge.id, "", problems) || (pairs.has(`${from}->${to}`) && label ? `${from}->${to}: ${label}` : `${from}->${to}`);
    pairs.add(`${from}->${to}`);
    const line = (from: Raw) => list(from.points).map(pair).filter((p): p is [number, number] => !!p);
    const points = line(edge);
    const place = pair(edge.label_at);
    const up = edge.portrait === undefined ? undefined : object(edge.portrait);
    const upright = up && { ...(line(up).length > 1 && { points: line(up) }), ...(pair(up.label_at) && { label_at: pair(up.label_at) }) };
    const heads = Array.isArray(edge.heads) && edge.heads.length === 2 ? edge.heads.map(String) as [string, string] : HEADS;
    const dash = edge.dash === "dashed" || edge.dash === "dotted" ? { dash: edge.dash as Dash } : {};
    return {
      id, from, to, label, type: string(edge.type, "", problems), heads, ...dash, ...paint(edge, `${at}.edges[${i}]`, problems),
      ...(edge.flow === true && { flow: true }),
      ...(points.length > 1 && { points }), ...(place && { label_at: place }), ...(upright && { portrait: upright }),
    };
  });

  // Every id names one item
  const items = new Set<string>(beside?.map((n) => n.id));
  for (const item of [...nodes, ...edges]) {
    if (items.has(item.id)) problems.push(`${at}: "${item.id}" is named twice`);
    items.add(item.id);
  }
  const all = [...beside ?? [], ...nodes];
  for (const n of nodes) if (n.parent && !all.some((m) => m.id === n.parent)) problems.push(`${at}: node "${n.id}" names no parent "${n.parent}"`);
  for (const edge of edges) {
    for (const end of [edge.from, edge.to]) if (!all.some((n) => n.id === end)) problems.push(`${at}: edge ${edge.id} names no node "${end}"`);
  }
  const given = nodes.filter((n) => n.at).length;
  if (!beside && given && given < nodes.length) problems.push(`${at}: give \`at\` on every node or on none`);

  const layout = raw.layout === "down" || raw.layout === "right" || raw.layout === "plot" || raw.layout === "figure" || carded(raw.layout) ? raw.layout as Layout : "auto";
  if (raw.layout !== undefined && raw.layout !== layout) problems.push(`${at}.layout: ${["auto", "right", "down", "cards", ...VISUALS, "plot", "figure"].join(", ")}, links, flow, around or map, not "${raw.layout}"`);
  if (carded(layout) && edges.length) problems.push(`${at}: a slide of cards draws no edges`);
  return { layout, nodes, edges, ...(raw.snug === true && { snug: true }) };
}


/** A value as an object; anything else as an empty one. */
function object(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Raw : {};
}

/** One of `options`, as given; none when not given, and a problem when it is none of them. */
function one<T extends string>(value: unknown, options: T[], at: string, problems: string[]): T | undefined {
  if (value === undefined) return undefined;
  if (options.includes(value as T)) return value as T;
  problems.push(`${at}: one of ${options.join(", ")}`);
  return undefined;
}

/** An item's colour as a key to spread: an identity `colour` (1–8) or a `hue` (0–360), never both;
 *  a hue out of range as none, a colour out of range or both a problem, as is neither when `needed`. */
function paint(raw: Raw, at: string, problems: string[], needed = false): { colour?: number; hue?: number } {
  const { colour, hue } = raw;
  if (colour !== undefined && hue !== undefined) problems.push(`${at}: colour or hue, not both`);
  else if (colour !== undefined) {
    if (Number.isInteger(colour) && (colour as number) >= 1 && (colour as number) <= 8) return { colour: colour as number };
    problems.push(`${at}.colour: 1 to 8`);
  } else if (typeof hue === "number" && hue >= 0 && hue <= 360) return { hue };
  else if (needed) problems.push(`${at}: a colour or hue`);
  return {};
}

/** An item's status as a key to spread: one of the vocabulary's (`STATUS_ICON`), else a problem. */
function status(raw: Raw, at: string, problems: string[]): { status?: Status } {
  const st = one(raw.status, STATUSES, `${at}.status`, problems);
  return st ? { status: st } : {};
}

/** Names, each a word, or a word and its colour. */
const named = (raw: unknown): Tagged[] => list(raw).flatMap((t): Tagged[] => {
  const { name, colour, hue } = typeof t === "string" ? { name: t } as Raw : object(t);
  if (typeof name !== "string" || !name) return [];
  return [{ name, ...(typeof colour === "number" && colour >= 1 && colour <= 8 ? { colour } : typeof hue === "number" ? { hue } : {}) }];
});

/** A node's tags, and the names of what it holds, as keys to spread. */
function tagged(raw: Raw): Pick<Node, "tags" | "holds"> {
  const [tags, holds] = [named(raw.tags), named(raw.holds)];
  return { ...(tags.length && { tags }), ...(holds.length && { holds }) };
}

/** A value as a point (`[x, y]`); anything else as none. */
function pair(value: unknown): [number, number] | undefined {
  return Array.isArray(value) && value.length === 2 && value.every((v) => typeof v === "number") ? value as [number, number] : undefined;
}

/** A value as a list; anything else as an empty one. */
function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** A value as text, noting a missing one when it is `required`. */
function string(value: unknown, at: string, problems: string[], required = false): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (required) problems.push(`${at}: required`);
  return "";
}
