/** Cards kept in files of their own (docs/configure/visuals.md): a slide names them in order (`cards: [orders,
 *  payments#Retries]`) and says how to arrange them. A card is a Markdown page, as mndsite and mndflow
 *  read one: its name, type and status in the frontmatter, what it says, and a card inside it for each
 *  `##` section. A link to another card on the slide is a line between them, named by the link's title.
 *  A name from `/` is a page of the site the deck names (`site:`), by the site's own `cards.json`. */
import { load } from "js-yaml";
import { Lexer, type Token, type Tokens } from "marked";
import { slug } from "../markdown";
import { card_of, is_system_card, named_in, parsed, system_of } from "./system";
import type { System } from "../../vendor/mnd-cards";

/** A card read: as a node of the slide, the cards inside it, and the addresses it links to. */
export type Card = { node: Record<string, unknown>; kids: Record<string, unknown>[]; links: { to: string; label: string }[] };
/** What was found, by the name a slide gives it: a card, or a data file's text; null when there is none.
 *  `system`: the one its cards belong to, where they belong to one; `home`, the address it was read from. */
export type Found = Map<string, Card | string | null> & { system?: System; home?: string };

type Site = { cards: Record<string, { title: string; summary?: string; kids?: string[]; to?: (string | { id?: string })[] }> };

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const BLOCK = /^```mndmap[^\n]*\n([\s\S]*?)^```/gm;


/** The cards and data files a page's slides name, and the site it takes pages from. */
export function named(page: string): { names: string[]; data: string[]; site?: string; system?: string } {
  const yaml = (text: string) => { try { return (load(text) ?? {}) as Record<string, unknown>; } catch { return {}; } };
  const { site, system } = yaml(FRONT.exec(page)?.[1] ?? "");
  const blocks = [...page.matchAll(BLOCK)].map((m) => yaml(m[1]!));
  const names = blocks.flatMap((b) => Array.isArray(b.cards) ? b.cards.map(String) : []);
  const data = blocks.flatMap((b) => typeof b.data === "string" ? [b.data] : []);
  return { names: [...new Set(names)], data: [...new Set(data)], ...(typeof site === "string" && { site: site.replace(/\/*$/, "/") }), ...(typeof system === "string" && { system }) };
}


/** What reads an address: its text, or null when there is none. */
export type Get = (url: string) => Promise<string | null>;

const fetched: Get = async (url) => {
  const r = await fetch(url).catch(() => null);
  return r?.ok && !r.headers.get("content-type")?.includes("html") ? r.text() : null;
};


/** Read every card and data file `page` names and `have` does not hold, from beside `base` (the page's own
 *  address). */
export async function gather(page: string, base: string, have: Found = new Map(), get = fetched): Promise<Found> {
  const { names, data, site, system: at } = named(page);
  const out: Found = new Map(have);
  let system = have.system ?? (at ? parsed(await get(new URL(at, base).href) ?? "") ?? undefined : undefined);
  // Card files with `key: value` lines are read together, so each knows the others
  const files = new Map<string, string>();
  let pages: Promise<Site | null> | undefined;
  await Promise.all(data.filter((n) => !out.get(n)).map(async (n) => { out.set(n, await get(new URL(n, base).href)); }));
  await Promise.all(names.filter((n) => !out.get(n)).map(async (name) => {
    if (name.startsWith("/")) {
      pages ??= site ? get(`${site}cards.json`).then((t) => t ? JSON.parse(t) as Site : null) : Promise.resolve(null);
      out.set(name, site_card(await pages, name));
      return;
    }
    const [file, part] = name.split("#");
    if (at && system && !part) {
      const own = named_in(system, name);
      if (own) return void out.set(name, card_of(system, own));
    }
    const text = await get(new URL(/\.mdx?$/.test(file!) ? file! : `${file}.md`, base).href);
    if (text !== null && !part && is_system_card(text)) files.set(name, text);
    out.set(name, text === null ? null : card(text, name, part));
  }));
  if (files.size) {
    const own = system_of(files);
    system ??= own;
    for (const name of files.keys()) { const c = named_in(own, name) ?? own.cards.find((k) => k.file === `${name}.md`); if (c) out.set(name, card_of(own, c)); }
  }
  if (system) out.system = system;
  const home = have.home ?? (at && system ? new URL(at, base).href : undefined);
  if (home) out.home = home;
  return out;
}


/** A Markdown page as a card, or the section of it called `part`. */
export function card(text: string, name: string, part?: string): Card | null {
  const front = FRONT.exec(text);
  const meta = (front ? load(front[1]!) ?? {} : {}) as Record<string, unknown>;
  const tokens = new Lexer().lex(front ? text.slice(front[0].length) : text).filter((t) => t.type !== "html");
  const top = tokens.find((t) => t.type === "heading" && t.depth === 1) as Tokens.Heading | undefined;
  const parts: { title: string; prose: Token[] }[] = [{ title: "", prose: [] }];
  for (const t of tokens) {
    if (t === top) continue;
    if (t.type === "heading" && t.depth === 2) parts.push({ title: t.text, prose: [] });
    else parts.at(-1)!.prose.push(t);
  }
  const [own, ...inside] = parts;
  const picked = part ? inside.find((p) => slug(p.title) === slug(part)) : own;
  if (!picked) return null;
  const word = (k: string) => typeof meta[k] === "string" ? meta[k] as string : undefined;
  const id = id_of(name);
  const kind = word("type")?.split(".").at(-1);
  return {
    node: { id, label: part ? picked.title : word("title") ?? word("name") ?? top?.text ?? name.split("/").at(-1), body: written(picked.prose),
            ...(!part && kind && { kind }), ...(!part && kind === "actor" && { role: "actor" }), ...(!part && meta.status !== undefined && { status: meta.status }) },
    kids: part ? [] : inside.map((p) => ({ id: `${id}.${slug(p.title)}`, label: p.title, body: written(p.prose), parent: id })),
    links: links((part ? [picked] : parts).flatMap((p) => p.prose)),
  };
}


/** A card's id: its file's name, so a card keeps it on every slide, in whatever folder. */
export function id_of(name: string): string {
  const [file, part] = name.split("#");
  const own = slug(file!.split("/").filter(Boolean).at(-1)?.replace(/\.mdx?$/, "") ?? "home");
  return part ? `${own}.${slug(part)}` : own;
}


/** A page of a site as a card. */
function site_card(site: Site | null, name: string): Card | null {
  const at = name.replace(/(.)\/$/, "$1");
  const page = site?.cards[at];
  if (!page) return null;
  // Its own links and its sections' (`/about#rules`)
  const reached = (key: string): string[] => {
    const c = site!.cards[key];
    return c ? [...(c.to ?? []).map((to) => (typeof to === "string" ? to : to.id ?? "").replace(/#.*$/, "")).filter(Boolean), ...(c.kids ?? []).filter((k) => k.startsWith(`${at}#`)).flatMap(reached)] : [];
  };
  const plain = (html = "") => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").trim();
  const id = id_of(at);
  return {
    node: { id, label: page.title, body: plain(page.summary) },
    kids: (page.kids ?? []).flatMap((k) => { const c = site!.cards[k]; return c ? [{ id: `${id}.${id_of(k)}`, label: c.title, body: plain(c.summary), parent: id }] : []; }),
    links: [...new Set(reached(at))].map((to) => ({ to, label: "" })),
  };
}


function links(tokens: Token[]): Card["links"] {
  return tokens.flatMap((t): Card["links"] => t.type === "link" ? [{ to: t.href, label: t.title ?? "" }]
    : [...("tokens" in t && t.tokens ? links(t.tokens) : []), ...(t.type === "list" ? links((t as Tokens.List).items) : [])]);
}


function written(tokens: Token[]): string {
  return tokens.map((t) => t.raw.trim()).filter(Boolean).join("\n\n");
}
