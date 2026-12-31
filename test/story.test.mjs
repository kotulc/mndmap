/** Stories and the visuals they are told with, tested as built (`npm run build` first). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { DeckError, gather, readPage, still, story, TEMPLATES, visual } from "../dist/lib/mndmap.js";
import { read_system } from "../vendor/mnd-cards.js";

const system = read_system(Object.entries({
  shop: "# Shop\nstatus: active\ndescription: Sells things.\ninputs: orders\noutputs: parcels\ncontains: Till, Shelf",
  till: "# Till\nstatus: active\ndescription: Takes money.\ninputs: orders\noutputs: sales\nuses: Bank",
  shelf: "# Shelf\nstatus: done\ndescription: Holds stock.\ninputs: sales\noutputs: parcels",
}).map(([name, said]) => ({ name: `${name}.md`, text: `${said}\n` })), { title: "Trade" });
const get = async (url) => url.endsWith("/system.json") ? JSON.stringify(system) : null;
const read = async (page) => readPage(page, await gather(page, "https://x.test/deck.md", undefined, get));
const slide = async (block, cards) => (await read(`---\ntitle: T\n---\n\n## One\n\nA line.\n\n\`\`\`mndmap\n${block}\n\`\`\`\n\n${cards}\n`)).slides.at(-1);
const draws = (s, name) => { for (let step = 0; step <= s.builds.length; step++) assert.match(still(s, step, name), /^<svg[\s\S]*<\/svg>$/, name); };
const three = "### 2024: Began\n\nA.\n\n### 2025: Grew\n\nB.\n\n### 2026: Now\n\nC.";

test("every template plays as it is, alone and filled from a system", async () => {
  for (const { id, beats } of TEMPLATES) for (const own of [undefined, system]) {
    const page = story(id, { title: "Ours: a story", system: own });
    const deck = await read(page);
    assert.equal(deck.title, "Ours: a story");
    assert.equal(deck.slides.length, beats.length + 1, id);
    deck.slides.forEach((s, i) => draws(s, `${id}${i}`));
    assert.ok(/^## .*\n\n<!-- note: /m.test(page), `${id}: its first slide says what goes there`);
  }
  assert.match(story("explain", { system }), /layout: map/);
  assert.throws(() => story("nope"), /explain/);
});

test("a timeline takes the time off each name; a cycle and a matrix draw", async () => {
  const time = still(await slide("layout: timeline", three), 0, "t");
  assert.match(time, />2024</);
  assert.match(time, />Began</);
  assert.doesNotMatch(time, /2024: Began/);
  draws(await slide("layout: cycle", three), "c");
  assert.match(still(await slide("layout: matrix\naxes:\n  across: [Easy, Hard]\n  up: [Useful, Vital]", "### A\n\n### B\n\n### C\n\n### D"), 0, "m"), /Vital/);
});

test("a matrix asks for four cards, and for both ends of each axis", async () => {
  await assert.rejects(slide("layout: matrix", three), DeckError);
  await assert.rejects(slide("layout: matrix\naxes:\n  across: [Easy]", "### A\n\n### B\n\n### C\n\n### D"), /axes/);
});

test("a card's heading can open with its color and icon, and a wrong word is only a name", async () => {
  const { nodes } = await slide("layout: grid", "### :blue clock: Hours\n\nA.\n\n### :green: Go\n\nB.\n\n### Plain\n\nC.");
  assert.deepEqual(nodes.map((n) => n.label), ["Hours", "Go", "Plain"]);
  assert.ok(nodes[0].icon);
  assert.ok(nodes[1].colour ?? nodes[1].hue);
});

test("a card opens with a picture, and never with a script", async () => {
  assert.match(still(await slide("layout: grid", "### One\n\n![A shot](shot.png)\n\nWords.\n\n### Two\n\nB."), 0, "p"), /shot\.png/);
  assert.doesNotMatch(still(await slide("layout: grid", "### One\n\n![A shot](javascript:alert(1))\n\nWords.\n\n### Two\n\nB."), 0, "p"), /href="javascript|src="javascript/);
});

test("around a card, and a map of all of them", () => {
  assert.match(still(visual(system, { layout: "around", of: "till" }).slides[0], 0, "a"), /Bank/);
  assert.match(still(visual(system, { layout: "map" }).slides[0], 0, "m"), /Shelf/);
  assert.throws(() => visual(system, { layout: "around", of: "nope" }), DeckError);
});
