/** System cards on a slide, tested as built (`npm run build` first): what a host imports. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DeckError, gather, place, readPage, still, visual } from "../dist/lib/mndmap.js";
import { deck_of, read_system } from "../vendor/mnd-cards.js";

const files = {
  shop: "# Shop\ntype: site\nstatus: active\ndescription: Sells things.\npurpose: To sell.\ninputs: orders\noutputs: parcels\nuses: Bank\n\n## Till\ndescription: Takes money.\n",
  bank: "# Bank\ntype: service\nstatus: done\ndescription: Keeps money.\npurpose: To keep.\ninputs: money\noutputs: receipts to Shop\n",
};
const system = read_system(Object.entries(files).map(([name, text]) => ({ name: `${name}.md`, text })), { title: "Trade" });
const web = { "https://x.test/system.json": JSON.stringify(system), ...Object.fromEntries(Object.entries(files).map(([n, t]) => [`https://x.test/${n}.md`, t])) };
const get = async (url) => web[url] ?? null;
const labels = (slide) => slide.nodes.map((n) => n.label);

test("a generated deck plays as it is, and every slide draws", async () => {
  const page = deck_of(system);
  const deck = readPage(page, await gather(page, "https://x.test/system.md", undefined, get));
  assert.equal(deck.title, "Trade");
  assert.ok(deck.slides.length >= 5);
  deck.slides.forEach((s, i) => { for (let step = 0; step <= s.builds.length; step++) assert.match(still(s, step, `s${i}`), /^<svg[\s\S]*<\/svg>$/); });
});

test("each visual of a system's cards draws", () => {
  for (const layout of ["links", "grid", "cards", "steps", "layers", "numbers", "compare", "board"]) {
    const { slides: [slide] } = visual(system, { layout, ...(layout === "board" && { by: "status" }) });
    assert.match(still(slide, 0, layout), /Shop/, layout);
  }
  assert.ok(labels(visual(system, { layout: "profile", cards: ["shop"] }).slides[0]).includes("Works with"));
});

test("a drawing of links holds the lines the cards state", () => {
  const [slide] = visual(system, { layout: "links" }).slides;
  assert.deepEqual(slide.edges.map((e) => [e.from, e.label, e.to]), [["shop", "uses", "bank"], ["bank", "receipts", "shop"]]);
});

test("a card that is not there is named", () => {
  assert.throws(() => visual(system, { cards: ["nope"] }), (e) => e instanceof DeckError && /nope/.test(e.problems.join()));
});

test("card files beside a page are read as one system, without a system file", async () => {
  const page = "---\ntitle: T\n---\n## Both\n\n```mndmap\nlayout: links\ncards: [shop, bank]\n```\n";
  const deck = readPage(page, await gather(page, "https://x.test/talk.md", undefined, get));
  assert.equal(deck.slides.at(-1).edges.length, 2);
});

test("what a card says is text in a still, never markup", () => {
  const sly = read_system([{ name: "a.md", text: "# <img src=x onerror=alert(1)>\ndescription: <script>alert(1)</script> hi\n" }]);
  for (const layout of ["grid", "links", "profile"]) assert.doesNotMatch(still(visual(sly, { layout, cards: [sly.cards[0].id] }).slides[0], 0, "x"), /<(img|script)/, layout);
});

const press = read_system([["hub", "inputs: docs\noutputs: pages\ncontains: Press, Reader"], ["press", "inputs: docs\noutputs: pages"], ["reader", "inputs: pages"]]
  .map(([name, text]) => ({ name: `${name}.md`, text: `# ${name}\ndescription: What it is.\n${text}\n` })), { title: "Press" });

test("a flow runs from what goes in to what comes out, inside the card that holds it", () => {
  const { slides: [slide] } = visual(press, { layout: "flow" });
  assert.deepEqual(slide.nodes.map((n) => [n.id, n.parent, n.end]), [["hub", undefined, undefined], ["press", "hub", undefined], ["reader", "hub", undefined], ["in.docs", undefined, "in"], ["out.pages", undefined, "out"]]);
  const svg = still(slide, 0, "f");
  const boxes = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" rx/g)].map((m) => m.slice(1).map(Number));
  const hub = boxes.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a));
  const rest = boxes.filter((b) => b !== hub);
  const inside = ([x, y, w, h]) => x >= hub[0] && y >= hub[1] && x + w <= hub[0] + hub[2] && y + h <= hub[1] + hub[3];
  assert.deepEqual(rest.map(inside).sort(), [false, false, true, true]);
});

test("a card shows what it holds and that it is presented, as words and never markup", () => {
  const parts = ["Till", "Shelf", "Door <b>", "Yard"].map((n) => `## ${n}\ndescription: Part.\n`).join("\n");
  const deep = read_system([{ name: "shop.md", text: `# Shop\ndescription: Sells.\noutputs: parcels\npresentation: https://x.test/talk/\n\n${parts}` }, { name: "bank.md", text: "# Bank\ndescription: Keeps.\ninputs: parcels\npresentation: https://x.test/bank/" }]);
  const { slides: [slide] } = visual(deep, { layout: "flow" });
  const [shop, bank] = ["shop", "bank"].map((id) => slide.nodes.find((n) => n.id === id));
  assert.deepEqual([shop.deck, shop.holds.map((h) => h.name), bank.deck, bank.holds], [undefined, ["Till", "Shelf", "Door <b>", "Yard"], true, undefined]);
  const drawn = still(slide, slide.builds.length, "deep");
  assert.match(drawn, /Till[\s\S]*Shelf[\s\S]*2 more/);
  assert.doesNotMatch(drawn, /<b>/);
});

test("a flow of cards that pass nothing on says so, and one is a slide of a generated deck", async () => {
  assert.throws(() => visual(read_system([{ name: "a.md", text: "# A\ndescription: a" }]), { layout: "flow" }), (e) => /nothing passes between/.test(e.problems.join()));
  const page = deck_of(press);
  const deck = readPage(page, await gather(page, "https://x.test/system.md", undefined, async (url) => url.endsWith("system.json") ? JSON.stringify(press) : null));
  assert.deepEqual(deck.slides.find((s) => s.title === "How it flows").builds.map((b) => b.text), ["press takes docs and gives pages.", "reader takes pages."]);
});

test("drawn either way, a flow's ends stand clear of the card that holds the rest, and no line crosses its name", () => {
  const { slides: [slide] } = visual(press, { layout: "flow" });
  for (const way of [false, true]) {
    const { boxes, routes } = place(slide, undefined, way);
    const hub = boxes.get("hub");
    const [at, size] = way ? ["y", "h"] : ["x", "w"];
    assert.ok(boxes.get("in.docs")[at] + boxes.get("in.docs")[size] < hub[at], `in, ${way}`);
    assert.ok(boxes.get("out.pages")[at] > hub[at] + hub[size], `out, ${way}`);
    if (way) for (const { points } of routes.values()) for (const p of points) assert.ok(p.y > hub.y + 46 || p.y < hub.y || p.x > hub.x + 60, "clear of the name");
  }
});

test("lines are straight or square, and clear of the cards between their ends", () => {
  for (const layout of ["right", "down"]) {
    const { slides: [slide] } = readPage(`---\ntitle: T\n---\n## S\n\n\`\`\`mndmap\nlayout: ${layout}\nnodes: [{ id: a, label: A }, { id: b, label: Between }, { id: c, label: C }, { id: d, label: D }]\nedges:\n  - { from: a, to: b, label: one }\n  - { from: b, to: c }\n  - { from: a, to: c, label: past it }\n  - { from: c, to: a }\n  - { from: a, to: d }\n  - { from: d, to: c }\n\`\`\`\n`);
    const { boxes, routes } = place(slide);
    assert.equal(routes.size, 6);
    for (const e of slide.edges) routes.get(e.id).points.slice(1).forEach((q, i) => {
      const p = routes.get(e.id).points[i];
      assert.ok(p.x === q.x || p.y === q.y, `${e.id} is square`);
      for (const [id, b] of boxes) if (id !== e.from && id !== e.to) assert.ok(Math.max(p.x, q.x) <= b.x || Math.min(p.x, q.x) >= b.x + b.w || Math.max(p.y, q.y) <= b.y || Math.min(p.y, q.y) >= b.y + b.h, `${e.id} goes round ${id}`);
    });
  }
});
