/** A deck's source: the text it is read from, by its file's name. */
import { read, type Deck } from "./deck";
import type { Found } from "./cards/files";
import { readPage } from "./page";


/** `name`: its file's name; `page`: a Markdown page, else a YAML deck. */
export type Source = { text: string; name: string; page: boolean };

/** A file's text as a source: a page by its `.md`, else a YAML deck. */
export function source(text: string, name: string): Source {
  return { text: text.replace(/^﻿/, ""), name, page: /\.(md|markdown)$/i.test(name) };
}


/** The deck a source describes; throws a DeckError listing every problem found. */
export function deck_of({ text, page }: Source, found?: Found): Deck {
  return page ? readPage(text, found) : read(text);
}
