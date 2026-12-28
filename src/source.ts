/** A deck's source: the text it is read from, kept beside it so the deck can be renamed and saved
 *  with everything else in the file (comments, order, spacing) as its author wrote it. */
import { dump, load } from "js-yaml";
import type { Tokens } from "marked";
import { read, type Deck } from "./deck";
import { slug } from "./markdown";
import type { Found } from "./cards/files";
import { readPage, split } from "./page";


/** `name`: its file's name; `page`: a Markdown page, else a YAML deck. */
export type Source = { text: string; name: string; page: boolean };

// A top-level `title` in YAML, with the indented lines it runs on to
const TITLE = /^title:.*(\n[ \t]+.*)*/m;


/** A file's text as a source: a page by its `.md`, else a YAML deck. */
export function source(text: string, name: string): Source {
  return { text: text.replace(/^﻿/, ""), name, page: /\.(md|markdown)$/i.test(name) };
}


/** The deck a source describes; throws a DeckError listing every problem found. */
export function deck_of({ text, page }: Source, found?: Found): Deck {
  return page ? readPage(text, found) : read(text);
}


/** The source with its deck titled `title`, and its file named after it. */
export function rename(from: Source, title: string): Source {
  // Worked on in `\n`, its own line ends put back after
  const ends = from.text.includes("\r\n") ? "\r\n" : "\n";
  const text = from.text.replace(/\r\n/g, "\n");
  const named = from.page ? page_titled(text, title) : yaml_titled(text, title);
  const type = /\.deck\.ya?ml$|\.[^.]+$/i.exec(from.name)?.[0] ?? "";
  return { ...from, text: named.replace(/\n/g, ends), name: slug(title) + type };
}


/** A page titled: in its frontmatter when that names it, and in its `# Title` when that is the
 *  deck's name (the only one, or the frontmatter's again). */
function page_titled(text: string, title: string): string {
  const { front, meta, tokens } = split(text);
  const body = text.slice(front.length);
  const named = typeof meta.title === "string" && !!meta.title;
  const [open, close] = [front.indexOf("\n") + 1, front.lastIndexOf("\n---")];
  const head = named ? front.slice(0, open) + yaml_titled(front.slice(open, close), title) + front.slice(close) : front;

  const at = tokens.findIndex((t) => t.type === "heading" && t.depth === 1);
  const heading = tokens[at] as Tokens.Heading | undefined;
  if (!heading || named && heading.text !== meta.title) return head + body;
  const before = tokens.slice(0, at).map((t) => t.raw).join("").length;
  const plain = title.replace(/[\\`*_[\]<>#&~]/g, "\\$&");
  return `${head}${body.slice(0, before)}# ${plain}\n\n${body.slice(before + heading.raw.length)}`;
}


/** YAML with its top-level `title` set: its line alone where it has one, else (written as JSON, or
 *  in a form the line does not fit) written out again. */
function yaml_titled(text: string, title: string): string {
  const line = text.replace(TITLE, () => dump({ title }, { lineWidth: -1 }).trimEnd());
  try {
    if ((load(line) as { title?: unknown }).title === title) return line;
  } catch { /* Written out again, below */ }
  return dump({ ...load(text) as object, title }, { lineWidth: -1 });
}
