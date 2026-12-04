/** A deck read from its YAML file and checked (docs/format.md): slides, each a drawing of nodes and
 *  edges and the builds that reveal it. Every problem found is reported at once, by its place. */
import { load } from "js-yaml";


export type Kind = "box" | "file" | "actor" | "note";
export type Node = { id: string; label: string; kind: Kind; at?: [number, number] };
export type Edge = { id: string; from: string; to: string; label: string };
export type Build = { show: string[]; mark: string[]; focus: string[]; text: string };
export type Slide = {
  title: string; text: string; layout: "right" | "down"; nodes: Node[]; edges: Edge[]; builds: Build[];
};
export type Deck = { title: string; pace: number; slides: Slide[] };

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
  const deck: Deck = {
    title: string(raw.title, "title", problems, true),
    pace: typeof raw.pace === "number" && raw.pace >= 0 ? raw.pace : 1.7,
    slides: list(raw.slides).map((s, i) => slide(object(s), `slides[${i}]`, problems)),
  };
  if (!deck.slides.length) problems.push("slides: a deck needs at least one slide");
  if (problems.length) throw new DeckError(problems);
  return deck;
}


/** One slide, its ids checked: nodes unique, edges between its nodes, builds naming its items. */
function slide(raw: Raw, at: string, problems: string[]): Slide {
  const nodes = list(raw.nodes).map((n, i) => {
    const node = object(n);
    const id = string(node.id, `${at}.nodes[${i}].id`, problems, true);
    const kind = (KINDS.includes(node.kind as Kind) ? node.kind : "box") as Kind;
    const place = Array.isArray(node.at) && node.at.length === 2 ? node.at.map(Number) as [number, number] : undefined;
    return { id, label: string(node.label, "", problems) || id, kind, ...(place && { at: place }) };
  });
  const edges = list(raw.edges).map((e, i) => {
    const edge = object(e);
    const [from, to] = ["from", "to"].map((k) => string(edge[k], `${at}.edges[${i}].${k}`, problems, true)) as [string, string];
    return { id: `${from}->${to}`, from, to, label: string(edge.label, "", problems) };
  });
  const builds = list(raw.builds).map((b) => {
    const build = object(b);
    const ids = (k: string) => list(build[k]).map(String);
    return { show: ids("show"), mark: ids("mark"), focus: ids("focus"), text: string(build.text, "", problems) };
  });

  // Every id names one item of the slide
  const items = new Set<string>();
  for (const item of [...nodes, ...edges]) {
    if (items.has(item.id)) problems.push(`${at}: "${item.id}" is named twice`);
    items.add(item.id);
  }
  for (const edge of edges) {
    for (const end of [edge.from, edge.to]) if (!nodes.some((n) => n.id === end)) problems.push(`${at}: edge ${edge.id} names no node "${end}"`);
  }
  builds.forEach((b, i) => {
    for (const id of [...b.show, ...b.mark, ...b.focus]) if (!items.has(id)) problems.push(`${at}.builds[${i}]: no item "${id}"`);
  });
  const given = nodes.filter((n) => n.at).length;
  if (given && given < nodes.length) problems.push(`${at}: give \`at\` on every node or on none`);

  return {
    title: string(raw.title, `${at}.title`, problems, true), text: string(raw.text, "", problems),
    layout: raw.layout === "down" ? "down" : "right", nodes, edges, builds,
  };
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
