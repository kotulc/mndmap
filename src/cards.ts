/** A markdown page read as a deck of cards, one per heading, inferred from plain markdown alone.
 *
 *  | Markdown | Card |
 *  |---|---|
 *  | `#` (or the page title) | the root: what the whole thing is |
 *  | `##`, `###`, `####` | sections, and sections in them, in reading order |
 *  | the first sentence, when a section opens with a paragraph | the card's one-line meaning |
 *  | the rest of the section, lists included | its detail, shown when the card is in focus |
 *  | a link to a heading in the page (`[pages](#build)`) | a relationship, labelled by the link's text |
 *  | a section naming another section's heading | a relationship, unlabelled |
 *  | a fence in `drawn` (a flowchart or site map) | its drawing, in the card's detail |
 *
 *  Card ids are the anchors the site gives the same headings, so a card and its section share a
 *  link. Links to other pages are checked and rewritten as the diagrams' are. */

import { posix } from "node:path";
import GithubSlugger from "github-slugger";
import matter from "gray-matter";
import { Marked, type Token, type Tokens } from "marked";
import { highlight } from "./code.js";
import type { Config } from "./config.js";
import { href as href_to, resolve, type Link } from "./links.js";
import type { Card, Deck, Head } from "./render/blocks.js";
import { esc } from "./render/text.js";
import { plain, type Page, type Site } from "./site.js";


/** Headings deeper than this are detail inside a card, not cards of their own. */
const DEEPEST = 4;

/** A paragraph's first sentence and the rest; a number it opens with (`**3. Push`) ends none. */
const SENTENCE = /^((?:[*_]*\d+\.\s|(?![*_]*\d+\.\s))[\s\S]+?[.!?])\s+(?=[A-Z`*_[(])([\s\S]*)$/;

/** A heading that states its own anchor: `## Workflow [#flow]`. */
const ANCHOR = /\s*\[#([^\]]+)\]\s*$/;

/** Lines of MDX that are code, not text. */
const CODE = /^(import\s.*\sfrom\s+['"]|export\s+(const|default|function)\b)/;

/** Mentions shorter than this are too likely to be chance. */
const SHORTEST = 4;

/** A deck read, with every link that left the page and where it went, and the pages it reached. */
export type Read = {
  deck: Deck; links: { node: string; link: Link }[]; pages: { node: string; url: string; hash?: string }[];
};


/** The page's text as a deck whose page links are relative to `from`; a fence `drawn` holds (by
 *  `drawing(lang, source)`) is shown as its drawing. */
export function deck(
  site: Site, page: Page, text: string, config: Config, from: string, href: string,
  drawn = new Map<string, string>(),
): Read {
  const lexer = new Marked();
  const { content, data } = matter(text);
  const tokens = lexer.lexer(content);
  // Headings are slugged as the site slugs them (every heading, in order), so a heading's card
  // and its anchor share an id
  const slugger = new GithubSlugger();
  const cards: Record<string, Card> = {};
  const order: string[] = [];
  const held = new Map<string, Token[]>();
  const headed = new Set<string>();
  const stack: Card[] = [];

  // A card under `parent`, holding nothing yet; a section of the root takes the next hue, its own wear it
  const add = (id: string, title: string, depth: number, parent: Card | null): Card => {
    const card: Card = {
      id, title, summary: "", body: "", face: "", depth, parent: parent?.id ?? null, kids: [], to: [], hue: 0,
    };
    parent?.kids.push(id);
    if (parent) card.hue = parent.parent === null ? parent.kids.length : parent.hue;
    cards[id] = card;
    order.push(id);
    held.set(id, []);
    return card;
  };

  // A heading's card, under the nearest shallower heading's
  const open = (id: string, title: string, depth: number) => {
    while (stack.length && stack[stack.length - 1]!.depth >= depth) stack.pop();
    const card = add(id, title, depth, stack[stack.length - 1] ?? null);
    headed.add(card.id);
    stack.push(card);
  };

  // Cards from headings; a first `#` is the root
  const first = tokens.find((t): t is Tokens.Heading => t.type === "heading");
  if (first?.depth !== 1) open(new GithubSlugger().slug(page.title), page.title, 1);
  for (const t of tokens) {
    const at = stack[stack.length - 1];
    const head = t.type === "heading" ? t as Tokens.Heading : null;
    const name = head ? plain(head.text.replace(ANCHOR, "")) : "";
    const id = head ? ANCHOR.exec(head.text)?.[1] ?? slugger.slug(name) : "";
    if (head && head.depth <= DEEPEST && (head.depth > 1 || !order.length)) open(id, name, head.depth);
    else if (t.type === "paragraph" && CODE.test(t.raw)) continue;
    else if (t.type === "code" && /^cards\b/.test(String((t as Tokens.Code).lang ?? ""))) continue;
    else if (at) held.get(at.id)!.push(t);
  }

  // Each card's text as HTML: links to cards become relationships, page links are checked
  const links: Read["links"] = [];
  const pages: Read["pages"] = [];
  for (const card of Object.values(cards)) {
    const marked = new Marked({
      renderer: {
        link({ href: ref, tokens: inner }) {
          const label = this.parser.parseInline(inner);
          const anchor = ref.startsWith("#") ? ref.slice(1) : "";
          if (anchor && cards[anchor]) {
            if (anchor !== card.id && !card.to.some((t) => t.id === anchor)) {
              card.to.push({ id: anchor, label: plain(label.replace(/<[^>]+>/g, "")) });
            }
            return `<a href="#${anchor}" data-card="${anchor}">${label}</a>`;
          }
          const link = resolve(site, ref, from, config.urls);
          if (link.kind === "broken" && !anchor) links.push({ node: card.id, link });
          if (link.kind === "page") pages.push({ node: card.id, url: link.page.url, hash: link.hash });
          const to = link.kind === "broken" ? ref : link.href;
          return `<a href="${to}"${link.kind === "external" ? ' rel="noopener"' : ""}>${label}</a>`;
        },
        // Images beside the page, as seen from wherever the deck is published
        image({ href: src, text: alt }) {
          const local = !/^([a-z][a-z+.-]*:|\/|#)/i.test(src);
          const to = local ? href_to(from, `/${posix.join(posix.dirname(page.path), src)}`, config.urls) : src;
          return `<img src="${to}" alt="${alt.replace(/"/g, "&quot;")}">`;
        },
        code({ text: source, lang }) {
          return drawn.get(drawing(lang ?? "", source)) ?? highlight(source, (lang ?? "").trim().split(/\s+/)[0]!.toLowerCase());
        },
      },
    });

    // The meaning is the first sentence, only when the section opens with a paragraph
    const own = (held.get(card.id) ?? []).filter((t) => t.type !== "space");
    const lead = own[0]?.type === "paragraph" ? (own[0] as Tokens.Paragraph).text : "";
    const [, said = lead, rest = ""] = SENTENCE.exec(lead) ?? [];
    card.summary = said ? `<p>${marked.parseInline(said)}</p>` : "";
    card.body = (rest ? marked.parse(rest) as string : "") + marked.parser(lead ? own.slice(1) : own);

    // In a line, it says the page's description (the root) or its meaning
    const desc = data.description ?? data.desc;
    const described = card.parent === null && typeof desc === "string" ? esc(desc) : "";
    card.face = described || card.summary.replace(/<[^>]+>/g, "").trim();
  }
  cards[order[0]!]!.head = header(data, config.labels);
  mentions(cards, headed);
  return { deck: { title: cards[order[0]!]!.title, root: order[0]!, cards, order, source: href }, links, pages };
}

/** What a page's frontmatter says under its title: its labels, under the keys named, date and reading time. */
function header(data: Record<string, unknown>, keys: string[]): Head {
  const labels = keys.flatMap((key) => [data[key] ?? []].flat().filter(Boolean).map((t) => ({ key, term: String(t) })));
  const date = data.date instanceof Date ? data.date.toISOString() : String(data.date ?? "");
  return {
    labels, ...(/^\d{4}-\d\d-\d\d/.test(date) ? { date: date.slice(0, 10) } : {}),
    ...(data.reading_time ? { minutes: Number(data.reading_time) } : {}),
  };
}

/** A drawn fence's key: its language (the first word, as fences reads it) and its source. */
export function drawing(lang: string, source: string): string {
  return `${lang.trim().split(/\s+/)[0]!.toLowerCase()}\n${source}`;
}

/** Link each section to the sections whose headings it names, unless one holds the other. */
function mentions(cards: Record<string, Card>, headed: Set<string>) {
  const holds = (a: string, b: string) => {
    for (let c = cards[b]; c; c = c.parent ? cards[c.parent] : undefined) if (c.id === a) return true;
    return false;
  };
  for (const id of headed) {
    const card = cards[id]!;
    for (const other of headed) {
      const title = cards[other]!.title;
      const linked = holds(id, other) || holds(other, id) || card.to.some((t) => t.id === other);
      if (title.length < SHORTEST || linked) continue;
      const word = new RegExp(`(^|[^\\w])(${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})(?!\\w)`);
      if (!word.test(`${card.summary} ${card.body}`.replace(/<[^>]+>/g, " "))) continue;
      card.to.push({ id: other, label: "" });
      const summary = mark(card.summary, other, word);
      if (summary !== card.summary) card.summary = summary;
      else card.body = mark(card.body, other, word);
    }
  }
}

/** The first mention outside a tag, link or code in `html`, made a link to card `id`. */
function mark(html: string, id: string, word: RegExp): string {
  let done = false;
  return html.split(/(<a\b[\s\S]*?<\/a>|<code>[\s\S]*?<\/code>|<[^>]+>)/).map((part, i) => {
    if (done || i % 2) return part;
    return part.replace(word, (all, pre: string, name: string) => {
      done = true;
      return `${pre}<a href="#${id}" data-card="${id}">${name}</a>`;
    });
  }).join("");
}
