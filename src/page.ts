/** A Markdown page as a deck (docs/configure/format.md): the page's title is the deck's, each `##` section a
 *  slide (its first paragraph the slide's line, the rest its body, a ```mndmap block its drawing
 *  and builds; with `layout: cards`, its `###` sections its cards, each holding those under it), and the page's opening, before its first section, its cover. A ```mndmap block
 *  before any section is the deck's drawing, for sections that `use` it. */
import { ID_HUES } from "@mnd/glyphs";
import { load } from "js-yaml";
import { Lexer, type Token, type Tokens } from "marked";
import { carded, check, DeckError, type Deck } from "./deck";
import { slug } from "./markdown";
import { csv, told } from "./plot/data";
import { id_of, type Card, type Found } from "./cards/files";
import { color_of, icon_words } from "./cards/wear";
import { where } from "./cards/live";
import { board, card_of, circle, compared, crossed, depth, flowing, held, lines_between, named_in, profile, side_of, SIDES } from "./cards/system";


// A page's frontmatter, and the id mndsite lets a heading carry (`## Name [#id]`)
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const ID = /\s*\[#([\w-]+)\]\s*$/;

// What a card wears, before its name: `### :clock: Faster`
const WORN = /^:([a-z][\w ,-]*):\s*/i;

// The most rows of a data file also written out as a table
const TOLD = 40;

type Raw = Record<string, unknown>;

/** A run of the page: a section (or the opening), its prose and its drawing's block. */
export type Part = { title: string; prose: Token[]; block?: Tokens.Code };

/** A page cut up: its frontmatter (as written and read), title, opening and sections, the deck's
 *  drawing's block, every top-level token in order, and the problems met. */
export type Split = {
  front: string; meta: Raw; title: string; opening: Part; parts: Part[]; drawing?: Tokens.Code;
  tokens: Token[]; problems: string[];
};


/** The deck a Markdown page describes; throws a DeckError listing every problem, each by its
 *  section (`## Name.builds[0]`). `found`: the cards its slides name, read from their files
 *  (`gather`, in cards/files.ts). */
export function readPage(text: string, found: Found = new Map()): Deck {
  const page = split(text);
  const { meta, title, opening, parts, drawing, problems } = page;
  const turns = new Map<unknown, number>();
  const { system } = found;
  const slides = [...(opens(page) ? [cover()] : []), ...parts.map(slide)];
  // What the system's colours and statuses mean, said once for the deck
  const legend = system?.legend.filter((r) => r.status || r.ink).map(({ name, ink, status }) => ({ name, ...(status ? { status } : ink) }));
  const raw = { ...(legend?.length && { legend }), ...meta, ...pick(drawing && yaml(drawing.text, "drawing", problems)), title, slides };

  // The deck's own checks, their places named by section
  const named = slides.map((s) => s.title === title ? "opening" : `## ${s.title}`);
  let deck: Deck | undefined;
  try {
    deck = check(raw);
  } catch (e) {
    if (!(e instanceof DeckError)) throw e;
    problems.push(...e.problems.map((p) => p.replace(/^slides\[(\d+)\]/, (_, i) => named[Number(i)] ?? _)));
  }
  if (problems.length || !deck) throw new DeckError(problems);
  // Where the site has a reader, a drawing of the system says where it is in it
  if (system?.reader && found.home) for (const [i, s] of slides.entries()) if (s.at) deck.slides[i]!.live = { reader: new URL(system.reader, found.home).href, at: s.at };
  return deck;

  // The opening as a slide, its line the page's description when it gives none
  function cover() {
    const own = slide({ ...opening, title });
    return own.text || typeof meta.description !== "string" ? own : { ...own, text: meta.description };
  }

  // Where what a block draws of the system is, when it draws any
  function placed(drawn: Raw) {
    const id = (name: unknown) => system && name !== undefined ? named_in(system, String(name))?.id : undefined;
    const [inside, of] = [id(drawn.inside), id(drawn.of)];
    const cards = Array.isArray(drawn.cards) ? drawn.cards.flatMap((name) => id(name) ?? []) : [];
    const layout = String(drawn.layout ?? "grid");
    return system && (cards.length || ["flow", "around", "map"].includes(layout)) ? { at: where(system, { layout, cards, ...(inside && { inside }), ...(of && { of }) }) } : {};
  }

  // A part as a slide: its block's drawing and builds, its first paragraph its line, the rest its body
  function slide(p: Part): Raw & { title: string; text: string; at?: string } {
    const prose = p.prose.filter((t) => t.type !== "space");
    const block = p.block ? yaml(p.block.text, `## ${p.title}`, problems) : {};
    // The section's own picture, for a figure; one in a section that draws nothing makes it a figure
    const shot = p.block && block.layout !== "figure" ? -1 : prose.findIndex(pictured);
    const seen = shot < 0 || block.image !== undefined ? undefined : prose.splice(shot, 1)[0] as Tokens.Paragraph;
    const picture = seen?.tokens[0] as Tokens.Image | undefined;
    const drawn: Raw = picture ? { ...block, layout: "figure", image: picture.href, alt: picture.text } : block;
    const first = prose[0]?.type === "paragraph" ? prose.shift() : undefined;
    const text = first ? plain(first).replace(/\s+/g, " ") : "";
    if (drawn.layout === "plot") return { ...plotted(drawn, prose, `## ${p.title}`), title: p.title, text };
    const at_it = placed(drawn);
    if (drawn.layout === "flow") return { ...flow(drawn, `## ${p.title}`), ...at_it, title: p.title, text, body: written(prose) };
    if (drawn.layout === "around" || drawn.layout === "map") return { ...told_of(drawn, `## ${p.title}`), ...at_it, title: p.title, text, body: written(prose) };
    if (Array.isArray(drawn.cards)) return { ...filed(drawn, `## ${p.title}`), ...at_it, title: p.title, text, body: written(prose) };
    const at = carded(drawn.layout) ? prose.findIndex(headed) : -1;
    const own = at < 0 ? prose : prose.slice(0, at);
    const nodes = at < 0 ? {} : { nodes: cards(prose.slice(at), Array.isArray(drawn.nodes) ? drawn.nodes : [], `## ${p.title}`, problems) };
    return { ...drawn, ...nodes, title: p.title, text, body: written(own) };
  }

  // A plot of the section's table, which stays in its body, or of a data file, a short one told there too
  function plotted(drawn: Raw, prose: Token[], at: string): Raw {
    const table = prose.find((t) => t.type === "table") as Tokens.Table | undefined;
    const row = (cells: Tokens.TableCell[]) => cells.map((c) => c.tokens.map(plain).join(""));
    if (typeof drawn.data !== "string") return { ...drawn, ...(table && { data: [row(table.header), ...table.rows.map(row)] }), body: written(prose) };
    const text = found.get(drawn.data);
    if (typeof text !== "string") problems.push(`${at}.data: no file "${drawn.data}"`);
    const rows = typeof text === "string" ? csv(text) : [["", ""], ["0", "0"]];
    const said = typeof text === "string" && rows.length <= TOLD ? [told(rows)] : [];
    return { ...drawn, data: rows, body: [written(prose), ...said].filter(Boolean).join("\n\n") };
  }

  // How work moves through a system, or through one of its cards (`inside`)
  function flow({ inside, ...drawn }: Raw, at: string): Raw {
    const own = { ...drawn, layout: "auto", hues: "none" };
    const holder = system && inside !== undefined ? named_in(system, String(inside)) : undefined;
    if (!system) problems.push(`${at}: a flow needs a system's cards, by \`system:\` in the frontmatter`);
    else if (inside !== undefined && !holder) problems.push(`${at}.inside: no card "${inside}"`);
    const made = system && flowing(system, holder?.id);
    if (system && !made) problems.push(`${at}: nothing passes between these cards. One's \`outputs\` has to name what another has in \`inputs\``);
    return { ...own, ...(made ?? { nodes: [{ id: "none", label: "" }], edges: [] }) };
  }

  // One card with all it works with (`of`), or all a card holds as tiles (`inside`)
  function told_of({ of, inside, ...drawn }: Raw, at: string): Raw {
    const none = { ...drawn, layout: "auto", nodes: [{ id: "none", label: "" }], edges: [] };
    const around = drawn.layout === "around";
    const name = around ? of : inside;
    if (!system) { problems.push(`${at}: ${around ? "what is around a card" : "a map"} needs a system's cards, by \`system:\` in the frontmatter`); return none; }
    const card = name === undefined ? undefined : named_in(system, String(name));
    if (name === undefined ? around : !card) { problems.push(`${at}.${around ? "of" : "inside"}: ${name === undefined ? "the card it is about" : `no card "${name}"`}`); return none; }
    const made = around ? circle(system, card!) : { nodes: held(system, card?.id) };
    if (!made.nodes.length) { problems.push(`${at}: ${around ? `${card!.name} works with no other card` : "there are no cards inside"}`); return none; }
    return { ...drawn, hues: "none", layout: around ? "auto" : "cards", ...(around && { snug: true }), ...made };
  }

  // A slide of cards from files: arranged, or (`links`) drawn as a diagram of the links between them
  function filed({ cards: names, by, ...drawn }: Raw, at: string): Raw {
    const read = (names as unknown[]).map(String).flatMap((name) => {
      const card = found.get(name);
      if (!card || typeof card === "string") problems.push(`${at}.cards: no card "${name}"${system ? `. The cards are ${system.cards.map((c) => c.id).join(", ")}` : ""}`);
      return card && typeof card !== "string" ? [card] : [];
    });
    const given = Array.isArray(drawn.nodes) ? drawn.nodes as Raw[] : [];
    // A card keeps its colour on every slide: the next one, the first time it is named
    for (const c of read) if (!turns.has(c.node.id)) turns.set(c.node.id, turns.size % ID_HUES.length + 1);
    const add = (n: Raw) => ({ ...n, ...given.find((g) => g?.id === n.id) });
    if (system && read.some((c) => named_in(system, String(c.node.id)))) return described(system, read, { by, ...drawn }, add, at);
    if (drawn.layout === "profile") problems.push(`${at}: a profile needs a system card, with inputs, outputs or a purpose`);
    if (drawn.layout !== "links") return { ...drawn, layout: drawn.layout ?? "grid", nodes: read.flatMap((c) => [add({ colour: turns.get(c.node.id), ...c.node }), ...c.kids.map(add)]) };
    const ids = new Set(read.map((c) => c.node.id));
    const edges = new Map(read.flatMap((c) => c.links.map((l) => ({ from: c.node.id, to: id_of(l.to.replace(/#.*$/, "")), ...(l.label && { label: l.label }) })))
      .filter((e) => ids.has(e.to) && e.to !== e.from).reverse().map((e) => [`${e.from}->${e.to}`, e]));
    return { ...drawn, layout: "auto", nodes: read.map((c) => { const { body: _, ...n } = add({ colour: turns.get(c.node.id), ...c.node }) as Raw; return n; }), edges: [...edges.values()].reverse() };
  }

  // The cards of a system, in their own colours: a profile, a board, their lines, or any other visual
  function described(sys: NonNullable<typeof system>, read: Card[], { by, ...drawn }: Raw, add: (n: Raw) => Raw, at: string): Raw {
    const ids = new Set(read.map((c) => String(c.node.id)));
    const own = { ...drawn, hues: "none" };
    if (drawn.layout === "profile") {
      if (read.length > 1) problems.push(`${at}: a profile is of one card`);
      return { ...own, nodes: read[0] ? profile(sys, named_in(sys, String(read[0].node.id))!).map(add) : [] };
    }
    if (drawn.layout === "board") {
      // By status, whether or not a card's face says it
      const nodes = board(by && by !== "status" ? read : read.map((c) => ({ node: { ...c.node, status: named_in(sys, String(c.node.id))!.status } })), String(by ?? "status"));
      if (typeof nodes === "string") problems.push(`${at}.${nodes}`);
      return { ...own, nodes: typeof nodes === "string" ? [] : nodes.map(add) };
    }
    if (drawn.layout === "compare" || drawn.layout === "matrix" && (drawn.rows !== undefined || drawn.columns !== undefined)) {
      const all = read.map((c) => named_in(sys, String(c.node.id))!);
      const { rows, columns, ...rest } = own as Raw;
      const [across, down] = [side_of(columns), side_of(Array.isArray(rows) ? rows[0] : rows)];
      if (columns !== undefined && (!across || !down || across === down)) problems.push(`${at}: with \`columns\`, it and \`rows\` are each one of ${SIDES.join(", ")}, and not the same`);
      const made = across && down ? crossed(sys, all, across, down) : compared(sys, all, rows === undefined ? undefined : (Array.isArray(rows) ? rows : [rows]).map(String));
      if (typeof made === "string") problems.push(`${at}.${made}`);
      return { ...rest, ...(typeof made === "string" ? { layout: "grid", nodes: read.map((c) => c.node) } : { nodes: made.nodes.map(add), ...(drawn.layout === "matrix" && { rows: made.rows }) }) };
    }
    if (drawn.layout === "links") {
      // All that one card holds stand in that card
      const held = new Set(sys.cards.filter((c) => ids.has(c.id)).map((c) => c.parent));
      const up = held.size === 1 ? sys.cards.find((c) => held.has(c.id) && !ids.has(c.id)) : undefined;
      const node = (n: Raw) => { const { body: _, tags: _t, ...bare } = add(n); return bare; };
      return { ...own, layout: "auto", snug: true, nodes: [...(up ? [node(card_of(sys, up).node)] : []), ...read.map((c) => ({ ...node(c.node), ...depth(sys, named_in(sys, String(c.node.id))!), ...(up && { parent: up.id }) }))], edges: lines_between(sys, ids) };
    }
    return { ...own, layout: drawn.layout ?? "grid", nodes: read.flatMap((c) => [add(c.node), ...c.kids.map(add)]) };
  }
}


/** The sections in `prose` as a slide's cards: each heading a card, its prose its body, held by the
 *  nearest heading above it of a lower depth. Its id is the heading's `[#id]`, else its title as one;
 *  a node `given` in the block by that id adds to it (a `hue`), any other is a card beside them. */
function cards(prose: Token[], given: Raw[], at: string, problems: string[]): Raw[] {
  const made: { depth: number; node: Raw; prose: Token[] }[] = [];
  const ids = new Set<string>();
  for (const t of prose) {
    if (!headed(t)) { made.at(-1)!.prose.push(t); continue; }
    const name = plain(t);
    const worn = WORN.exec(name);
    const label = name.replace(ID, "").replace(WORN, "");
    const wears = worn ? wear(worn[1]!, `${at}: ${label}`, problems) : {};
    const base = ID.exec(name)?.[1] ?? slug(label);
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    const holder = made.filter((m) => m.depth < t.depth).at(-1);
    made.push({ depth: t.depth, node: { id, label, ...wears, ...(holder && { parent: holder.node.id }) }, prose: [] });
  }
  return [
    ...made.map(({ node, prose: said }) => ({ ...node, body: written(said), ...given.find((g) => g?.id === node.id) })),
    ...given.filter((g) => !ids.has(String(g?.id))),
  ];
}


/** What a card's heading says it wears, `:clock:` or `:blue clock:`. */
function wear(said: string, at: string, problems: string[]): Raw {
  const out: Raw = {};
  for (const word of said.trim().split(/[\s,]+/)) {
    const [icon, ink] = [icon_words(word), color_of(word)];
    if (ink) Object.assign(out, ink);
    else if (icon.name) out.icon = icon.name;
    else problems.push(`${at}: no icon or color "${word}". ${icon.hint}`);
  }
  return out;
}


/** Whether a token is a paragraph of one picture alone. */
function pictured(t: Token): boolean {
  return t.type === "paragraph" && t.tokens?.length === 1 && t.tokens[0]!.type === "image";
}


/** Whether a token is a heading. */
function headed(t: Token): t is Tokens.Heading {
  return t.type === "heading";
}


/** Tokens as the Markdown they were written in. */
function written(tokens: Token[]): string {
  return tokens.map((t) => t.raw.trim()).filter(Boolean).join("\n\n");
}


/** A page cut at its sections. */
export function split(text: string): Split {
  const problems: string[] = [];
  const found = FRONT.exec(text);
  const meta = found ? yaml(found[1]!, "frontmatter", problems) : {};
  const tokens = new Lexer().lex(found ? text.slice(found[0].length) : text);
  let title = typeof meta.title === "string" ? meta.title : "";
  let drawing: Tokens.Code | undefined;
  const opening: Part = { title: "", prose: [] };
  const parts: Part[] = [];

  for (const t of tokens) {
    const part = parts.at(-1) ?? opening;
    // A comment is for whoever writes the page next, not for its readers
    if (t.type === "html" && /^\s*<!--[\s\S]*-->\s*$/.test(t.raw)) continue;
    if (t.type === "heading" && t.depth === 1) title ||= plain(t);
    else if (t.type === "heading" && t.depth === 2) parts.push({ title: plain(t).replace(ID, ""), prose: [] });
    else if (t.type === "code" && t.lang === "mndmap") {
      if (parts.length ? part.block : drawing) problems.push(`${parts.length ? `## ${part.title}` : "opening"}: one mndmap block only`);
      if (parts.length) part.block = t as Tokens.Code;
      else drawing = t as Tokens.Code;
    } else part.prose.push(t);
  }
  if (!title) problems.push("title: a page needs a `title` in its frontmatter, or a `# Title`");
  return { front: found?.[0] ?? "", meta, title, opening, parts, drawing, tokens, problems };
}


/** Whether a page opens with a slide of its own: its opening says something, or it names a `cover`. */
export function opens({ opening, meta }: Pick<Split, "opening" | "meta">): boolean {
  return !!meta.cover || opening.prose.some((t) => t.type !== "space");
}


/** A drawing's keys from a block's YAML. */
function pick(raw: Raw | undefined): Raw {
  return raw ? { nodes: raw.nodes, edges: raw.edges, layout: raw.layout } : {};
}


/** A token's words, without their Markdown. */
function plain(t: Token): string {
  return "tokens" in t && t.tokens ? t.tokens.map(plain).join("") : "text" in t ? String(t.text) : "";
}


/** A block's YAML as an object, noting a problem at `at` when it does not read. */
function yaml(text: string, at: string, problems: string[]): Raw {
  try {
    const value = load(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value as Raw : {};
  } catch (e) {
    problems.push(`${at}: yaml: ${(e as Error).message.split("\n")[0]}`);
    return {};
  }
}
