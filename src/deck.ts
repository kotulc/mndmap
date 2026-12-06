/** A deck read from its YAML file and checked (docs/format.md): slides, each a drawing of nodes and
 *  edges (its own, or drawn from the deck's) and the builds that reveal it. Every problem found is
 *  reported at once, by its place. */
import { load } from "js-yaml";


export type Kind = "box" | "file" | "actor" | "note";
/** `body`: Markdown under the label, making the node a card of text. */
export type Node = { id: string; label: string; body: string; kind: Kind; at?: [number, number] };
export type Edge = { id: string; from: string; to: string; label: string };
export type Build = { show: string[]; mark: string[]; focus: string[]; text: string };
export type Layout = "right" | "down";

/** Nodes and edges, and how they are laid out when not given. */
export type Sketch = { layout: Layout; nodes: Node[]; edges: Edge[] };

/** A slide's sketch holds what it draws; `use` when part of it is drawn from the deck's drawing;
 *  `body`, Markdown, is its content beside the drawing, or in place of one. */
export type Slide = Sketch & { title: string; text: string; body: string; use: boolean; builds: Build[] };
export type Deck = { title: string; pace: number; drawing: Sketch; slides: Slide[] };

const KINDS: Kind[] = ["box", "file", "actor", "note"];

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
  const problems: string[] = [];
  let parsed: unknown;
  try {
    parsed = load(text);
  } catch (e) {
    throw new DeckError([`yaml: ${(e as Error).message.split("\n")[0]}`]);
  }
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
    const kind = (KINDS.includes(node.kind as Kind) ? node.kind : "box") as Kind;
    const place = Array.isArray(node.at) && node.at.length === 2 ? node.at.map(Number) as [number, number] : undefined;
    return { id, label: string(node.label, "", problems) || id, body: string(node.body, "", problems), kind, ...(place && { at: place }) };
  });
  const edges = list(raw.edges).map((e, i) => {
    const edge = object(e);
    const [from, to] = ["from", "to"].map((k) => string(edge[k], `${at}.edges[${i}].${k}`, problems, true)) as [string, string];
    return { id: `${from}->${to}`, from, to, label: string(edge.label, "", problems) };
  });

  // Every id names one item
  const items = new Set<string>(beside?.map((n) => n.id));
  for (const item of [...nodes, ...edges]) {
    if (items.has(item.id)) problems.push(`${at}: "${item.id}" is named twice`);
    items.add(item.id);
  }
  const all = [...beside ?? [], ...nodes];
  for (const edge of edges) {
    for (const end of [edge.from, edge.to]) if (!all.some((n) => n.id === end)) problems.push(`${at}: edge ${edge.id} names no node "${end}"`);
  }
  const given = nodes.filter((n) => n.at).length;
  if (!beside && given && given < nodes.length) problems.push(`${at}: give \`at\` on every node or on none`);

  return { layout: raw.layout === "down" ? "down" : "right", nodes, edges };
}


/** A value as an object; anything else as an empty one. */
function object(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Raw : {};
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
