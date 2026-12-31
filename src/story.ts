/** Stories to start from (docs/get-started/stories.md): each a few beats in the order a listener needs them, written out as an
 *  ordinary page that plays at once. What to put in each beat is a note in the page, which only its editor sees. With a
 *  system, the beats its cards can answer are filled from them. */
import { flow_of, front, layer, scene, type Scene, type System } from "../vendor/mnd-cards";


/** A beat: its slide's title and line, a note for its author, and its block and cards. `from`: the scene that takes its
 *  place where there is a system with such a thing to show. */
type Beat = { title: string; text: string; note: string; draw?: string; cards?: string; from?: (s: System, top?: string) => Scene | undefined };
export type Template = { id: string; name: string; why: string; beats: Beat[] };

const card = (name: string, ...said: string[]) => `### ${name}\n\n${said.join("\n\n")}`;
const cards = (...all: string[]) => all.join("\n\n");

const parts: Beat = {
  title: "What it is made of", text: "Three parts, each with one job.", note: "Name the parts and say what each does in one sentence. An icon and a color help people find a part again.",
  draw: "layout: grid", cards: cards(card(":blue document: First part", "What it does."), card(":purple gear: Second part", "What it does."), card(":green globe: Third part", "What it does.")),
  from: (_, top) => ({ view: "map", ...(top && { of: top }), title: "What it is made of", text: "Open a card to read it." }),
};
const working: Beat = {
  title: "How it works", text: "Follow one thing from start to end.", note: "Tell it as one trip through the system. Say one thing a step.",
  draw: "layout: steps\nbuilds:\n  - mark: [it-goes-in]\n    text: What starts it.\n  - mark: [it-changes]\n    text: What is done to it.\n  - mark: [it-comes-out]\n    text: What you get.",
  cards: cards(card("It goes in", "What arrives, and from whom."), card("It changes", "What happens to it."), card("It comes out", "What leaves, and who uses it.")),
  from: (s, top) => flow_of(s, top) ? { view: "flow", ...(top && { of: top }), title: "How it works" } : { view: "relations", ...(top && { of: top }), title: "How it works" },
};

export const TEMPLATES: readonly Template[] = [
  {
    id: "explain", name: "Explain how something works", why: "For someone new to it",
    beats: [
      { title: "The problem", text: "Say what is hard today, in one sentence.", note: "Start with the listener, not with the thing. What do they do now, and what goes wrong?" },
      parts, working,
      { title: "The part that matters most", text: "What everything else depends on.", note: "Slow down here. If they remember one part, which should it be?",
        draw: "layout: compare", cards: cards(card("Without it", "What goes wrong."), card("With it", "What changes.")),
        from: (s, top) => { const c = busiest(s, top); return c ? { view: "around", of: c } : undefined; } },
      { title: "Where to start", text: "The first thing to try, and how long it takes.", note: "One action. Add a link to it: `link: { title: Try it, url: … }` in a mndmap block." },
    ],
  },
  {
    id: "case", name: "Make the case for a change", why: "For someone who decides",
    beats: [
      { title: "Where we are", text: "What happens today, and to whom.", note: "A fact they already agree with." },
      { title: "What it costs", text: "Three figures, in the same unit where you can.", note: "Replace each figure with a real one, and say where it is from. Figures in one unit get bars.",
        draw: "layout: numbers", cards: cards(card("Last year", "**0**", "What was counted."), card("This year", "**0**", "What was counted."), card("Next year", "**0**", "If nothing changes.")) },
      { title: "What we propose", text: "Say it in one sentence.", note: "Then the same questions, asked of today and of the change.",
        draw: "layout: compare", cards: cards(card("Today", "What we do now.") + "\n\n#### Time\n\nHow long it takes.\n\n#### Cost\n\nWhat it costs.", card("With the change", "What we would do.") + "\n\n#### Time\n\nHow long it would take.\n\n#### Cost\n\nWhat it would cost.") },
      { title: "What it takes", text: "From a yes to the first result.", note: "Each card's name opens with its time.",
        draw: "layout: timeline", cards: cards(card("Week 1: Agree", "Who decides, and on what."), card("Week 4: Try it", "The smallest version that shows if it works."), card("Week 8: Decide again", "What we need to see to go on.")) },
      { title: "What we need from you", text: "One decision, and by when.", note: "Make it easy to say yes to." },
    ],
  },
  {
    id: "options", name: "Choose between options", why: "For a team that has to agree",
    beats: [
      { title: "What we are choosing", text: "The question, and why now.", note: "One question. Say what happens if nobody decides." },
      { title: "The options", text: "The same questions, asked of each.", note: "Two to four options. Keep the same questions under each, so they line up.",
        draw: "layout: compare", cards: ["Option A", "Option B", "Option C"].map((n) => `${card(n, "What it is.")}\n\n#### Good at\n\nIts best point.\n\n#### Bad at\n\nIts worst point.`).join("\n\n") },
      { title: "How they stand", text: "Worth it against the work.", note: "Move each option under the part it belongs in.",
        draw: "layout: matrix\naxes:\n  across: [Little work, Much work]\n  up: [Little value, Much value]", cards: cards("### :green: Do now\n\n#### Option A", "### :blue: Plan for\n\n#### Option B", "### Maybe later\n\n#### Option C", "### Leave") },
      { title: "What we suggest", text: "The option, and the one reason that decides it.", note: "Say what would change your mind, too." },
    ],
  },
  {
    id: "update", name: "Report on progress", why: "For people who follow the work",
    beats: [
      { title: "In one line", text: "Are we on track, and what changed?", note: "If they leave now, this is what they take with them." },
      { title: "In numbers", text: "What we count, and how it moved.", note: "Replace the table. A row for each week; it is drawn as a plot.", draw: "layout: plot\nlabel: What is counted", cards: "| Week | Planned | Done |\n|---|---|---|\n| 1 | 0 | 0 |\n| 2 | 5 | 4 |\n| 3 | 10 | 9 |\n| 4 | 15 | 15 |" },
      { title: "Where things stand", text: "What is done, and what is being worked on.", note: "Move a card to another column as its work goes on.",
        draw: "layout: matrix\naxes:\n  across: [Started, Finished]\n  up: [Extra, Needed]", cards: cards("### Being worked on\n\n#### A piece of work", "### :green: Done\n\n#### A finished piece", "### Ideas", "### Extras done"),
        from: (s) => new Set(s.cards.flatMap((c) => c.status ?? [])).size > 1 ? { view: "card", of: "" } : undefined },
      { title: "What comes next", text: "The next three things, in order.", note: "Each with its time.", draw: "layout: timeline", cards: cards(card("This week: First", "What will be done."), card("Next week: Second", "What will be done."), card("This month: Third", "What will be done.")) },
      { title: "Where we need help", text: "What is in the way, and who can move it.", note: "Leave this out when nothing is." },
    ],
  },
  {
    id: "loop", name: "Show a cycle", why: "For something that repeats",
    beats: [
      { title: "Why it goes round", text: "What each turn makes better.", note: "Say what is different after one turn." },
      { title: "One turn", text: "Each step leads to the next, and the last to the first.", note: "Three to eight steps.",
        draw: "layout: cycle", cards: cards(card(":document: Plan", "Choose one thing."), card(":gear: Build", "Make the smallest version."), card(":chart: Measure", "See what happened."), card(":book: Learn", "Decide what to do next.")) },
      { title: "What sets the pace", text: "The step that takes longest.", note: "This is where to spend effort first." },
    ],
  },
];


/** The card most others work with, among those a system is made of. */
function busiest(system: System, top?: string): string | undefined {
  const { cards: all, lines } = layer(system, top);
  const own = all.filter((c) => !c.outside);
  const count = (id: string) => [...lines, ...system.flow ?? []].filter((l) => l.from === id || l.to === id).length;
  return [...own].sort((a, b) => count(b.id) - count(a.id))[0]?.id;
}


/** A template as a page. `system`: whose cards fill the beats they can; `source`: its address, from the page. */
export function story(id: string, { title, system, source = "system.json" }: { title?: string; system?: System; source?: string } = {}): string {
  const from = TEMPLATES.find((t) => t.id === id);
  if (!from) throw new Error(`no story "${id}". The stories are ${TEMPLATES.map((t) => t.id).join(", ")}`);
  const top = system && front(system);
  const name = title ?? system?.title ?? from.name;
  const slides = from.beats.map((b) => {
    const note = `<!-- note: ${b.note} -->`;
    const own = system && (b.from ? from_system(system, b, top) : "");
    if (own) return own.replace("\n", () => `\n\n${note}\n`);
    return [`## ${b.title}`, note, b.text, ...(b.draw ? [`\`\`\`mndmap\n${b.draw}\n\`\`\``] : []), ...(b.cards ? [b.cards] : [])].join("\n\n");
  });
  const line = system?.description ?? "Say who it is for, and what they will know at the end.";
  return [`---\ntitle: ${JSON.stringify(name)}\n${system ? `system: ${source}\n` : ""}---`, `# ${name}`, line, ...slides].join("\n\n") + "\n";
}

function from_system(system: System, beat: Beat, top?: string): string {
  const of = beat.from!(system, top);
  if (!of) return "";
  if (of.view !== "card") return scene(system, of);
  const stood = system.cards.filter((c) => c.status && !c.outside);
  return `## ${beat.title}\n\n${beat.text}\n\n\`\`\`mndmap\nlayout: board\nby: status\ncards: [${stood.map((c) => c.id).join(", ")}]\n\`\`\``;
}
