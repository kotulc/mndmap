/** System cards on a slide (docs/system-cards.md): a card of a system as a node with its look and what it
 *  says, and the slides only a system can fill: a `profile` of one card, a `board` of many, and `links`
 *  drawn from the lines the system holds. The cards are read by the suite's one reader, `vendor/mnd-cards`. */
import { flow_of, front, join, key, layer, read_cards, read_look, short, type Entry as SystemCard, type System } from "../../vendor/mnd-cards";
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
      ...system.cards.filter((k) => k.parent === c.id).map((k) => ({ id: `${c.id}.${k.id}`, label: k.name, body: k.description ?? "", parent: c.id, ...look(k) })),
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


/** One card with what goes in, what comes out, and the cards it works with round it. */
export function profile(system: System, c: SystemCard): Raw[] {
  const column = (id: string, label: string, kids: Raw[]) => kids.length ? [{ id: `${c.id}.${id}`, label, body: "", plain: true }, ...kids.map((k, i) => ({ id: `${c.id}.${id}.${i + 1}`, body: "", ...k, parent: `${c.id}.${id}` }))] : [];
  const { cards, lines } = layer(system, c.parent, { near: true });
  // Each card it works with once, with all that passes between the two
  const others = new Map<string, Raw & { said: string[] }>();
  for (const l of lines.filter((l) => l.from === c.id || l.to === c.id)) {
    const out = l.from === c.id;
    const o = cards.find((k) => k.id === (out ? l.to : l.from))!;
    const had = others.get(o.id) ?? others.set(o.id, { label: o.name, said: [], ...look(o), kind: undefined, status: undefined }).get(o.id)!;
    const said = short(l.label);
    if (l.kind !== "mention" && said) had.said.push(l.kind === "data" ? `${out ? "Gets" : "Gives"} ${said}` : out ? `${c.name} ${said} it` : `${said.replace(/^./, (x) => x.toUpperCase())} ${c.name}`);
  }
  const said = [c.purpose ? `**Purpose.** ${c.purpose}` : "", c.maintains.length ? `**Maintains**\n\n${list(c.maintains)}` : "",
    ...c.facts.map((f) => `**${f.name.replace(/^./, (x) => x.toUpperCase())}.** ${f.value}`)].filter(Boolean).join("\n\n");
  const own = card_of(system, c).node;
  return [
    ...column("in", "Goes in", c.inputs.map((label) => ({ label }))),
    { ...own, body: said || c.description || "" },
    ...column("out", "Comes out", c.outputs.map((label) => ({ label }))),
    ...column("with", "Works with", [...others.values()].map(({ said: all, ...o }) => ({ ...o, body: all.join(". ") }))),
  ];
}


/** Cards side by side, asked the same questions: those most of them answer, in one order, a gap where one
 *  says nothing. */
export function compared(system: System, cards: SystemCard[]): Raw[] {
  const asked = [["Purpose", (c: SystemCard) => c.purpose ?? ""], ["Inputs", (c: SystemCard) => c.inputs.join(", ")], ["Outputs", (c: SystemCard) => c.outputs.join(", ")],
    ["Maintains", (c: SystemCard) => c.maintains.join(", ")]] as const;
  const kept = asked.filter(([, of]) => cards.filter(of).length > cards.length / 2).slice(0, 3);
  return cards.flatMap((c) => {
    const { tags: _, body: _b, ...node } = card_of(system, c).node;
    return [node, ...kept.map(([label, of]) => ({ id: `${c.id}.${key(label)}`, label, body: of(c) || "–", parent: c.id, facet: true, ...c.ink }))];
  });
}


const STATUSES = ["done", "active", "blocked", "planned"];

/** Cards in a column for each status, type or tag they have, those with none last. */
export function board(cards: { node: Raw }[], by: string): Raw[] | string {
  if (!["status", "type", "tag"].includes(by)) return `by: status, type or tag, not "${by}"`;
  const word = ({ node }: { node: Raw }) => String((by === "status" ? node.status : by === "type" ? node.kind : (node.tags as { name: string }[] | undefined)?.[0]?.name) ?? "");
  const words = [...new Set(cards.map(word))].sort((a, b) => !a ? 1 : !b ? -1 : by === "status" ? STATUSES.indexOf(a) - STATUSES.indexOf(b) : 0);
  return words.flatMap((w) => {
    const id = `${by}.${key(w || "none")}`;
    return [{ id, label: w ? w.replace(/^./, (x) => x.toUpperCase()) : `No ${by}`, body: "", plain: true, ...(by === "status" && w && { status: w }) },
      // The column says it, so its cards need not
      ...cards.filter((c) => word(c) === w).map((c) => ({ ...c.node, parent: id, ...(by === "status" && { status: undefined }), ...(by === "type" && { kind: undefined }) }))];
  });
}
