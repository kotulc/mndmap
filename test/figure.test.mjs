/** A figure with an older picture over it, tested as built (`npm run build` first). */
import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DeckError, pages, placed, readPage } from "../dist/lib/mndmap.js";
import { Wipe } from "../dist/lib/wipe.js";

const read = (block) => readPage(`---\ntitle: T\n---\n\n## One\n\nA line.\n\n![The shop](new.png)\n\n\`\`\`mndmap\nlayout: figure\n${block}\n\`\`\`\n`);

test("both pictures are found beside the file", () => {
  const { figure } = placed(read("before: old.png\nnames: [2020, Now]"), "https://x.test/decks/a.md").slides.at(-1);
  assert.deepEqual([figure.src, figure.before, figure.names], ["https://x.test/decks/new.png", "https://x.test/decks/old.png", ["2020", "Now"]]);
});

test("a page shows both, the older first", () => {
  const text = [...pages(read("before: old.png"), "a").values()].join("");
  assert.ok(text.indexOf("Before: The shop](old.png)") > 0 && text.indexOf("old.png") < text.indexOf("After: The shop](new.png)"));
});

test("an unsafe address, and one name, are problems", () => {
  assert.throws(() => read("before: javascript:alert(1)"), DeckError);
  assert.throws(() => read("before: old.png\nnames: [Old]"), DeckError);
});

test("the wipe is a slider with a name", () => {
  const html = renderToStaticMarkup(createElement(Wipe, { before: "old.png", names: ["2020", "Now"] }));
  assert.match(html, /type="range"[^>]*aria-label="How much of &quot;2020&quot;/);
});
