/** A deck read from its YAML file and checked (docs/format.md): slides, each a drawing of nodes and
 *  edges (its own, or drawn from the deck's) and the builds that reveal it. Every problem found is
 *  reported at once, by its place. */
import { load } from "js-yaml";


/** `role`: its key in mndflow's vocabulary (`@mnd/glyphs`), giving its shape and default icon; `kind`:
 *  the word it shows; `icon`: a vocabulary icon in place of the role's; `hue`: its colour's hue (0–360);
 *  `parent`: the node holding it; `body`: Markdown under the label, making it a card of text; `w`,
 *  `h`: its size, given (as a generated deck gives it) in place of the one estimated from its text;
 *  `size`: its label's size in px; `well`: the tiles drawn inside it (mndflow's map chips). */
export type Node = {
  id: string; label: string; body: string; role: string; kind: string; icon?: string; hue?: number; parent?: string;
  at?: [number, number]; w?: number; h?: number; size?: number; well?: Well;
};

/** A well: the tiles a node holds, in the room from `top` px down to its foot (inset 8px a side);
 *  each tile placed and sized as shares (0–1) of that room. A tile shows its label at `size` px,
 *  its role's icon (or its own), its hue lightened by `grade` steps; `more` is the "+N more" tile;
 *  `swatch` draws a relation's stroke in place of an icon. */
export type Well = { top: number; tiles: Tile[] };
export type Tile = {
  id: string; label: string; x: number; y: number; w: number; h: number; role?: string; icon?: string; hue?: number;
  grade?: number; size?: number; more?: boolean; swatch?: { dash?: Dash; hue?: number };
};
/** `type`: its relation's name; `heads`: the shapes at its start and end (vocabulary names, `none`);
 *  `dash`: dashed or dotted; `flow`: a dataflow, a datum travels it when its build plays; `points`: its line, given end to end (with its nodes' `at`), and
 *  `label_at` its label's place. */
export type Edge = {
  id: string; from: string; to: string; label: string; type: string; heads: [string, string]; dash?: Dash; hue?: number; flow?: boolean;
  points?: [number, number][]; label_at?: [number, number];
};
export type Dash = "dashed" | "dotted";
export type Build = { show: string[]; mark: string[]; focus: string[]; text: string };
/** A drawing's direction: `auto` runs right on a wide stage and down on an upright one. */
export type Layout = "right" | "down" | "auto";

/** Nodes and edges, and how they are laid out when not given. */
export type Sketch = { layout: Layout; nodes: Node[]; edges: Edge[] };

/** A slide's sketch holds what it draws; `use` when part of it is drawn from the deck's drawing;
 *  `body`, Markdown, is its content beside the drawing, or in place of one. */
export type Slide = Sketch & { title: string; text: string; body: string; use: boolean; builds: Build[] };
export type Deck = { title: string; pace: number; drawing: Sketch; slides: Slide[] };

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
  const deck: Deck = {
    title: string(raw.title, "title", problems, true),
    pace: typeof raw.pace === "number" && raw.pace >= 0 ? raw.pace : 1.7,
    drawing,
    slides: list(raw.slides).map((s, i) => slide(object(s), drawing, `slides[${i}]`, problems)),
  };
  if (!deck.slides.length) problems.push("slides: a deck needs at least one slide");
  if (problems.length) throw new DeckError(problems);
  return deck;
}


/** One slide, its ids checked: builds naming its items; nodes it uses naming the deck's, and its
 *  own nodes given beside them. */
function slide(raw: Raw, deck: Sketch, at: string, problems: string[]): Slide {
  const use = raw.use !== undefined;
  const named = raw.use === "all" ? [] : list(raw.use).map(String);
  const used = raw.use === "all" ? deck.nodes : deck.nodes.filter((n) => named.includes(n.id));
  for (const id of named) if (!deck.nodes.some((n) => n.id === id)) problems.push(`${at}.use: the deck's drawing has no node "${id}"`);
  const own = sketch(raw, at, problems, use ? used : undefined);
  if (use && own.nodes.some((n) => !n.at)) problems.push(`${at}: a node added to the deck's drawing needs \`at\``);

  // The deck's edges come along between the nodes used
  const kept = new Set(used.map((n) => n.id));
  const nodes = [...used, ...own.nodes];
  const edges = [...deck.edges.filter((e) => kept.has(e.from) && kept.has(e.to)), ...own.edges];
  const items = new Set([...nodes, ...edges].map((item) => item.id));
  const builds = list(raw.builds).map((b) => {
    const build = object(b);
    const ids = (k: string) => list(build[k]).map(String);
    return { show: ids("show"), mark: ids("mark"), focus: ids("focus"), text: string(build.text, "", problems) };
  });
  builds.forEach((b, i) => {
    for (const id of [...b.show, ...b.mark, ...b.focus]) if (!items.has(id)) problems.push(`${at}.builds[${i}]: no item "${id}"`);
  });

  return {
    title: string(raw.title, `${at}.title`, problems, true), text: string(raw.text, "", problems),
    body: string(raw.body, "", problems),
    layout: own.layout, use, nodes, edges, builds,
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
    const icon = string(node.icon, "", problems) || shape?.icon;
    const parent = string(node.parent, "", problems);
    const place = pair(node.at);
    const size = (k: "w" | "h" | "size") => typeof node[k] === "number" && node[k] > 0 ? { [k]: node[k] as number } : {};
    const well = node.well === undefined ? undefined : tiles(node.well, `${at}.nodes[${i}].well`, problems);
    return {
      id, label: node.label === undefined ? id : string(node.label, "", problems), body: string(node.body, "", problems), role, kind,
      ...(icon && { icon }), ...hue(node.hue), ...(parent && { parent }), ...(place && { at: place }), ...size("w"), ...size("h"),
      ...size("size"), ...(well && { well }),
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
    const points = list(edge.points).map(pair).filter((p): p is [number, number] => !!p);
    const place = pair(edge.label_at);
    const heads = Array.isArray(edge.heads) && edge.heads.length === 2 ? edge.heads.map(String) as [string, string] : HEADS;
    const dash = edge.dash === "dashed" || edge.dash === "dotted" ? { dash: edge.dash as Dash } : {};
    return {
      id, from, to, label, type: string(edge.type, "", problems), heads, ...dash, ...hue(edge.hue),
      ...(edge.flow === true && { flow: true }),
      ...(points.length > 1 && { points }), ...(place && { label_at: place }),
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

  const layout = raw.layout === "down" || raw.layout === "right" ? raw.layout : "auto";
  return { layout, nodes, edges };
}


/** A node's well, checked: every tile an id, a label and a place within the well. */
function tiles(value: unknown, at: string, problems: string[]): Well {
  const raw = object(value);
  const share = (v: unknown) => typeof v === "number" && v >= 0 && v <= 1;
  return {
    top: typeof raw.top === "number" ? raw.top : 0,
    tiles: list(raw.tiles).map((t, i) => {
      const tile = object(t);
      const id = string(tile.id, `${at}.tiles[${i}].id`, problems, true);
      const [x, y, w, h] = (["x", "y", "w", "h"] as const).map((k) => {
        if (!share(tile[k])) problems.push(`${at}.tiles[${i}].${k}: a share from 0 to 1`);
        return share(tile[k]) ? tile[k] as number : 0;
      }) as [number, number, number, number];
      const swatch = tile.swatch === undefined ? undefined : object(tile.swatch);
      const role = string(tile.role, "", problems);
      const icon = string(tile.icon, "", problems);
      return {
        id, label: tile.label === undefined ? id : string(tile.label, "", problems), x, y, w, h,
        ...(role && { role }), ...(icon && { icon }), ...hue(tile.hue),
        ...(typeof tile.grade === "number" && { grade: tile.grade }), ...(typeof tile.size === "number" && { size: tile.size }),
        ...(tile.more === true && { more: true }),
        ...(swatch && { swatch: { ...(swatch.dash === "dashed" || swatch.dash === "dotted" ? { dash: swatch.dash as Dash } : {}), ...hue(swatch.hue) } }),
      };
    }),
  };
}


/** A value as an object; anything else as an empty one. */
function object(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Raw : {};
}

/** A hue (0–360) as a key to spread; anything else as none. */
function hue(value: unknown): { hue?: number } {
  return typeof value === "number" && value >= 0 && value <= 360 ? { hue: value } : {};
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
