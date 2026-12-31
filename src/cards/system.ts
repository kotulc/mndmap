/** System cards on a slide (docs/configure/system-cards.md): a card of a system as a node with its look and what it
 *  says, and the slides only a system can fill: a `profile` of one card, a `board` of many, and `links`
 *  drawn from the lines the system holds. The cards are read by the suite's one reader, `vendor/mnd-cards`. */
import { around, flow_of, front, join, key, layer, read_cards, read_look, short, thing, type Entry as SystemCard, type System } from "../../vendor/mnd-cards";
import type { Card } from "./files";


type Raw = Record<string, unknown>;

// A pair of `key: value` that only a system card opens with
const SAID = /^(?:[-*+]\s+)?(?:\*\*)?(description|summary|purpose|inputs?|outputs?|maintains|type|kind)(?:\*\*)?\s*:/im;


/** Whether a card file is written as a system card. */
export function is_system_card(text: string): boolean {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? "";
  return /^(description|summary|purpose|inputs|outputs|maintains|relations|part of|tags)\s*:/im.test(front) || SAID.test(text.slice(front.length).split(/^##\s/m)[0]!);
}


/** Card files read as one system, each by the name a slide gives it. */
export function system_of(files: Map<string, string>, look?: string): System {
  return join([...files].flatMap(([name, text]) => read_cards(text, `${name}.md`)), look ? read_look(look) : undefined);
}


/** A system from its file; none when it is not one. */
export function parsed(text: string): System | null {
  try {
    const got = JSON.parse(text) as System;
    return Array.isArray(got?.cards) && Array.isArray(got.lines) ? got : null;
  } catch { return null; }
}


/** The card a slide names: by its id, its name, or its file's. */
export function named_in(system: System, name: string): SystemCard | undefined {
  const own = name.split("/").at(-1)!.replace(/\.mdx?$/, "");
  return system.cards.find((c) => c.id === own) ?? system.cards.find((c) => key(c.name) === key(own));
}


const list = (all: string[]) => all.map((x) => `- ${x}`).join("\n");
const look = (c: SystemCard, show?: System["show"]): Raw => ({ icon: c.icon, ...(c.type && shows(show, "type") && { kind: c.type }), ...(c.status && shows(show, "status") && { status: c.status }), ...c.ink });
/** What a card has more of than its face says: the cards inside it, or a presentation where there is nothing inside. */
export const depth = (system: System, c: SystemCard): Raw => ({ ...(c.deck && !c.kids.length && !c.pages && { deck: true }),
  ...(c.kids.length && shows(system.show, "parts") && { holds: c.kids.flatMap((id) => { const k = system.cards.find((x) => x.id === id); return k ? [{ name: k.name, ...k.ink }] : []; }) }) });
/** Whether the look lets a card's face show this. */
const shows = (show: System["show"], what: NonNullable<System["show"]>[number]) => !show || show.includes(what);

/** A system's card as a slide holds one: its description, and inside it each thing it says and each part. */
export function card_of(system: System, c: SystemCard): Card {
  const facet = (title: string, body: string) => body ? [{ id: `${c.id}.${key(title)}`, label: title, body, parent: c.id, facet: true, ...c.ink }] : [];
  return {
    node: { id: c.id, label: c.name, body: shows(system.show, "description") ? c.description ?? "" : "", ...look(c, system.show), ...(c.tags.length && shows(system.show, "tags") && { tags: c.tags.map((t) => ({ name: t, ...system.tags.find((r) => key(r.name) === key(t))?.ink })) }) },
    kids: [
      ...facet("Purpose", c.purpose ?? ""), ...facet("Inputs", list(c.inputs)), ...facet("Outputs", list(c.outputs)), ...facet("Maintains", list(c.maintains)),
      ...c.facts.flatMap((f) => facet(f.name.replace(/^./, (x) => x.toUpperCase()), f.value)),
      ...c.sections.flatMap((s) => facet(s.title, s.body)),
      ...system.cards.filter((k) => k.parent === c.id).map((k) => ({ id: `${c.id}.${k.id}`, label: k.name, body: k.description ?? "", parent: c.id, ...(!shows(system.show, "parts") && { unsaid: true }), ...look(k, system.show) })),
    ],
    links: [],
  };
}


/** The lines between the cards a slide shows, each end raised to the shown card that holds it. */
export function lines_between(system: System, ids: Set<string>): Raw[] {
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const up = (id: string) => { let at = by.get(id); while (at && !ids.has(at.id)) at = at.parent ? by.get(at.parent) : undefined; return at?.id; };
  const out = new Map<string, { from: string; to: string; labels: string[]; quiet: boolean; ink?: Raw }>();
  for (const l of system.lines) {
    const [from, to] = [up(l.from), up(l.to)];
    if (!from || !to || from === to) continue;
    const had = out.get(`${from}->${to}`) ?? { from, to, labels: [], quiet: true };
    if (l.label && !had.labels.includes(l.label)) had.labels.push(l.label);
    out.set(`${from}->${to}`, { ...had, quiet: had.quiet && l.kind === "mention", ...(had.ink ?? l.ink ? { ink: had.ink ?? l.ink } : {}) });
  }
  return [...out.values()].map(({ from, to, labels, quiet, ink }) => ({ from, to, ...ink, ...(labels.length && { label: short(labels.join(", ")) }), ...(quiet && { dash: "dotted" }) }));
}


/** How work moves through the cards inside `parent` (the one that holds all the rest, when none): each, what it gives
 *  the next in its own colour, what goes in and what comes out at the ends, and round them the card that holds
 *  them. Null when nothing passes from one to another. */
export function flowing(system: System, parent = front(system)): { nodes: Raw[]; edges: Raw[] } | null {
  const flow = flow_of(system, parent);
  if (!flow) return null;
  const by = new Map(system.cards.map((c) => [c.id, c]));
  const holder = parent ? by.get(parent) : undefined;
  const node = (c: SystemCard): Raw => ({ id: c.id, label: c.name, ...look(c, system.show) });
  const inner = (c: SystemCard): Raw => ({ ...node(c), ...depth(system, c) });
  return {
    nodes: [...(holder ? [node(holder)] : []), ...flow.cards.map((c) => ({ ...inner(c), ...(holder && { parent: holder.id }) })),
      ...flow.ends.map((e) => ({ id: e.id, label: e.name, role: "note", end: e.side }))],
    edges: flow.lines.map((l) => ({ from: l.from, to: l.to, flow: true, ...by.get(l.from)?.ink, ...(l.label && { label: short(l.label) }) })),
  };
}


/** One card with everything it works with, wherever in the system that is. */
export function circle(system: System, c: SystemCard): { nodes: Raw[]; edges: Raw[] } {
  const { cards, ends, lines } = around(system, c.id);
  if (!lines.length) return { nodes: [], edges: [] };
  const by = new Map(system.cards.map((x) => [x.id, x]));
  return {
    nodes: [...cards.map((x) => ({ id: x.id, label: x.name, ...look(x, system.show), ...depth(system, x) })), ...ends.map((e) => ({ id: e.id, label: e.name, role: "note", end: e.side }))],
    edges: lines.map((l) => ({ from: l.from, to: l.to, ...(l.kind === "data" ? { flow: true, ...by.get(l.from)?.ink } : l.ink), ...(l.label && { label: short(l.label) }), ...(l.kind === "mention" && { dash: "dotted" }) })),
  };
}


/** All a card holds (every card, when none), and what those hold, to be tiled. */
export function held(system: System, parent?: string): Raw[] {
  const node = (c: SystemCard, up?: string): Raw => ({ id: c.id, label: c.name, body: shows(system.show, "description") ? c.description ?? "" : "", ...look(c, system.show), ...(up && { parent: up }) });
  const inside = (id?: string) => system.cards.filter((c) => !c.outside && !c.is && c.parent === id);
  return inside(parent).flatMap((c) => [node(c), ...inside(c.id).map((k) => node(k, c.id))]);
}


/** The cards `c` works with, each once, with all that passes between the two. */
function works_with(system: System, c: SystemCard): Raw[] {
  const { cards, lines } = layer(system, c.parent, { near: true });
  const others = new Map<string, Raw & { said: string[] }>();
  for (const l of lines.filter((l) => l.from === c.id || l.to === c.id)) {
    const out = l.from === c.id;
    const o = cards.find((k) => k.id === (out ? l.to : l.from))!;
    const had = others.get(o.id) ?? others.set(o.id, { label: o.name, said: [], ...look(o), kind: undefined, status: undefined }).get(o.id)!;
    const said = short(l.label);
    if (l.kind !== "mention" && said) had.said.push(l.kind === "data" ? `${out ? "Gets" : "Gives"} ${said}` : out ? `${c.name} ${said} it` : `${said.replace(/^./, (x) => x.toUpperCase())} ${c.name}`);
  }
  return [...others.values()].map(({ said, ...o }) => ({ ...o, body: said.join(". ") }));
}


/** One card with what goes in, what comes out, and the cards it works with round it. */
export function profile(system: System, c: SystemCard): Raw[] {
  const column = (id: string, label: string, kids: Raw[]) => kids.length ? [{ id: `${c.id}.${id}`, label, body: "", plain: true }, ...kids.map((k, i) => ({ id: `${c.id}.${id}.${i + 1}`, body: "", ...k, parent: `${c.id}.${id}` }))] : [];
  const said = [c.purpose ? `**Purpose.** ${c.purpose}` : "", c.maintains.length ? `**Maintains**\n\n${list(c.maintains)}` : "",
    ...c.facts.map((f) => `**${f.name.replace(/^./, (x) => x.toUpperCase())}.** ${f.value}`)].filter(Boolean).join("\n\n");
  const own = card_of(system, c).node;
  return [
    ...column("in", "Inputs", c.inputs.map((label) => ({ label }))),
    { ...own, body: said || c.description || "" },
    ...column("out", "Outputs", c.outputs.map((label) => ({ label }))),
    ...column("with", "Related", works_with(system, c)),
  ];
}


// What a card can be asked, in the order it is; its facts and sections go by their own names
const ASKED = ["Description", "Purpose", "Inputs", "Outputs", "Maintains", "Parts", "Related", "Tags", "Type", "Status"];
/** The four asked when a slide does not say. */
const USUAL = ["Purpose", "Inputs", "Outputs", "Maintains"];
const upper = (word: string) => word.replace(/^./, (x) => x.toUpperCase());

/** The same questions asked of each card, those most of them answer when none are given. What a card takes in, gives and
 *  works with stands in its answer as chips, each in the colour of the card it comes from. */
export function compared(system: System, cards: SystemCard[], rows?: string[]): { nodes: Raw[]; rows: string[] } | string {
  const all = cards.map((c) => answers(system, c));
  const known = [...new Set([...ASKED, ...all.flatMap((a) => [...a.keys()])])];
  const asked = rows?.map((r) => known.find((k) => key(k) === key(r)) ?? (key(r) === "components" ? "Parts" : r));
  const lost = asked?.find((r) => !all.some((a) => a.has(r)));
  if (lost !== undefined) return `rows: no card here says "${lost}". They say ${known.filter((k) => all.some((a) => a.has(k))).join(", ").toLowerCase()}`;
  const kept = asked ?? USUAL.filter((k) => all.filter((a) => a.has(k)).length > cards.length / 2);
  return { rows: kept, nodes: cards.flatMap((c, i) => {
    const { tags: _, body: _b, ...node } = card_of(system, c).node;
    return [node, ...kept.flatMap((label) => {
      const id = `${c.id}.${key(label)}`;
      const said = all[i]!.get(label);
      const cell = { id, label, parent: c.id, facet: true, ...c.ink };
      return !Array.isArray(said) ? [{ ...cell, body: said ?? "" }] : [cell, ...said.map((chip, n) => ({ ...chip, id: `${id}.${n + 1}`, parent: id }))];
    })];
  }) };
}


/** All a card answers, by the question: in words, or as chips. */
function answers(system: System, c: SystemCard): Map<string, string | Raw[]> {
  const out = new Map<string, string | Raw[]>();
  const put = (name: string, said: string | Raw[] | undefined) => { if (said?.length) out.set(name, said); };
  const by = (id?: string) => system.cards.find((k) => k.id === id);
  // Those that hold it, and those it holds, pass on the same things under their own names
  const over = (a: SystemCard, b: SystemCard) => { for (let at = by(b.parent); at; at = by(at.parent)) if (at === a) return true; return false; };
  const apart = system.cards.filter((k) => k !== c && !over(k, c) && !over(c, k));
  const same = (list: string[], x: string) => list.some((y) => thing(y) === thing(x));
  /** What passes, by its name alone, with where from and where to. */
  const passed = (x: string, side: "in" | "out"): Raw => {
    const [from, into] = [apart.filter((k) => same(k.outputs, x)), apart.filter((k) => same(k.inputs, x))];
    const ink = side === "out" ? c.ink : from[0]?.ink;
    const [, name = x, more] = /^(.*?)\s*\((.*)\)$/.exec(x) ?? [];
    const says = (side === "in" ? from : into).map((k) => k.name).join(", ");
    return { label: name, facet: true, ...(ink ?? { alien: true }), body: [more && upper(more), says && `${side === "in" ? "From" : "Into"} ${says}`].filter(Boolean).join(". ") };
  };
  put("Description", c.description);
  put("Purpose", c.purpose);
  put("Inputs", c.inputs.map((x) => passed(x, "in")));
  put("Outputs", c.outputs.map((x) => passed(x, "out")));
  put("Maintains", c.maintains.map((label) => ({ label, facet: true })));
  put("Parts", c.kids.flatMap((id) => by(id) ?? []).filter((k) => !k.is).map((k) => ({ ...chip(system, k), facet: true })));
  put("Related", works_with(system, c).map((o) => ({ ...o, facet: true, ...("hue" in o || "colour" in o ? {} : { alien: true }) })));
  put("Tags", c.tags.map((t) => ({ label: t, facet: true, ...(tag_ink(system, t) ?? { alien: true }) })));
  put("Type", c.type && upper(c.type));
  put("Status", c.status && [{ label: upper(c.status), icon: `status_${c.status}`, facet: true }]);
  for (const f of c.facts) put(upper(f.name), f.value);
  for (const x of c.sections) put(x.title, x.body);
  return out;
}

const tag_ink = (system: System, tag: string) => system.tags.find((r) => key(r.name) === key(tag))?.ink;
const chip = (system: System, c: SystemCard): Raw => ({ label: c.name, icon: c.icon, body: shows(system.show, "description") ? c.description ?? "" : "", ...(c.ink ?? { alien: true }) });


/** What cards can be told apart by, for the sides of a matrix. */
export const SIDES = ["status", "type", "tag", "part of"] as const;
type Side = typeof SIDES[number];
export const side_of = (word: unknown): Side | undefined => SIDES.find((s) => key(s) === key(String(word)) || s === "tag" && key(String(word)) === "tags");

/** Cards in columns by one thing and rows by another, each in every cell it belongs to; those with none last. */
export function crossed(system: System, cards: SystemCard[], columns: Side, rows: Side): { nodes: Raw[]; rows: string[] } {
  const by = (id?: string) => system.cards.find((c) => c.id === id);
  const of = (c: SystemCard, side: Side): string[] => { const all = side === "tag" ? c.tags : [side === "status" ? c.status : side === "type" ? c.type : by(c.parent)?.name]; const said = all.flatMap((x) => x ? [upper(x)] : []); return said.length ? said : [""]; };
  const words = (side: Side) => [...new Set(cards.flatMap((c) => of(c, side)))].sort((a, b) => !a ? 1 : !b ? -1 : side === "status" ? STATUSES.indexOf(a.toLowerCase()) - STATUSES.indexOf(b.toLowerCase()) : 0);
  const none = (side: Side) => side === "part of" ? "Not in another" : `No ${side}`;
  const wears = (side: Side, word: string): Raw => {
    if (side === "status" && word) return { icon: `status_${word.toLowerCase()}`, alien: true };
    const holder = side === "part of" ? system.cards.find((c) => upper(c.name) === word) : undefined;
    return { ...(holder && { icon: holder.icon }), ...(holder?.ink ?? (side === "tag" ? tag_ink(system, word) : undefined) ?? { alien: true }) };
  };
  const [across, down] = [words(columns), words(rows)];
  const drawn = new Set<string>();
  return { rows: down.map((r) => r || none(rows)), nodes: across.flatMap((col) => {
    const id = `${key(columns)}.${key(col || "none")}`;
    return [{ id, label: col || none(columns), ...wears(columns, col) }, ...down.flatMap((row) => {
      const cell = `${id}.${key(row || "none")}`;
      return [{ id: cell, label: row || none(rows), parent: id, facet: true, ...wears(rows, row), icon: undefined }, ...cards.filter((c) => of(c, columns).includes(col) && of(c, rows).includes(row)).map((c) => {
        // By its own id, so that a build can name it; again, by its place too
        const own = drawn.has(c.id) ? `${cell}.${c.id}` : c.id;
        drawn.add(c.id);
        return { id: own, parent: cell, ...chip(system, c) };
      })];
    })];
  }) };
}


const STATUSES = ["done", "active", "blocked", "planned"];

/** Cards in a column for each status, type or tag they have, those with none last. */
export function board(cards: { node: Raw }[], by: string): Raw[] | string {
  if (!["status", "type", "tag"].includes(by)) return `by: status, type or tag, not "${by}"`;
  const word = ({ node }: { node: Raw }) => String((by === "status" ? node.status : by === "type" ? node.kind : (node.tags as { name: string }[] | undefined)?.[0]?.name) ?? "");
  const words = [...new Set(cards.map(word))].sort((a, b) => !a ? 1 : !b ? -1 : by === "status" ? STATUSES.indexOf(a) - STATUSES.indexOf(b) : 0);
  return words.flatMap((w) => {
    const id = `${by}.${key(w || "none")}`;
    return [{ id, label: w ? w.replace(/^./, (x) => x.toUpperCase()) : `No ${by}`, body: "", plain: true },
      // The column says it, so its cards need not
      ...cards.filter((c) => word(c) === w).map((c) => ({ ...c.node, parent: id, ...(by === "status" && { status: undefined }), ...(by === "type" && { kind: undefined }) }))];
  });
}
