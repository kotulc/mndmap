/** A Markdown page as a deck (docs/format.md): the page's title is the deck's, each `##` section a
 *  slide (its first paragraph the slide's line, the rest its body, a ```mndmap block its drawing
 *  and builds), and the page's opening, before its first section, a title slide. A ```mndmap block
 *  before any section is the deck's drawing, for sections that `use` it. */
import { load } from "js-yaml";
import { Lexer, type Token, type Tokens } from "marked";
import { check, DeckError, type Deck } from "./deck";


// A page's frontmatter, and the id mndsite lets a heading carry (`## Name [#id]`)
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const ID = /\s*\[#[\w-]+\]\s*$/;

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
 *  section (`## Name.builds[0]`). */
export function readPage(text: string): Deck {
  const { meta, title, opening, parts, drawing, problems } = split(text);
  const slides = [...(opens(opening) ? [slide({ ...opening, title })] : []), ...parts.map(slide)];
  const raw = { ...meta, ...pick(drawing && yaml(drawing.text, "drawing", problems)), title, slides };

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
  return deck;

  // A part as a slide: its block's drawing and builds, its first paragraph its line, the rest its body
  function slide(p: Part) {
    const prose = p.prose.filter((t) => t.type !== "space");
    const first = prose[0]?.type === "paragraph" ? prose.shift() : undefined;
    const drawn = p.block ? yaml(p.block.text, `## ${p.title}`, problems) : {};
    return { ...drawn, title: p.title, text: first ? plain(first).replace(/\s+/g, " ") : "", body: prose.map((t) => t.raw.trim()).join("\n\n") };
  }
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


/** Whether a page's opening says anything, and so is a slide of its own. */
export function opens(opening: Part): boolean {
  return opening.prose.some((t) => t.type !== "space");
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
