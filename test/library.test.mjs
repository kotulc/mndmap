/** The library both apps open on, tested as built (`npm run build` first). */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { id_of, Library, media_at, sites_of } from "../dist/lib/library.js";

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const web = (pages) => { globalThis.fetch = async (at) => pages[at] ? new Response(JSON.stringify(pages[at])) : new Response("", { status: 404 }); };

const HUB = "https://hub.test/", SHOP = "https://shop.test/docs/";
const mnd = { title: "The Shop", icon: "/mark.svg", charts: [{ title: "How it works", url: "/decks/how.md", page: "/about" }, { title: "No address" }] };

test("the site holding the app is first, by its own word, then the hub, then the rest", async () => {
  web({ [`${SHOP}mnd.json`]: mnd,
    [`${HUB}api/network`]: { sites: [{ title: "Bank", url: "https://bank.test/", kind: "project" }, { title: "Hub", url: HUB, kind: "home" }, { title: "The Shop", url: SHOP, kind: "project" }] },
    [`${HUB}api/charts?limit=200`]: { charts: [{ title: "Rates", url: "https://bank.test/rates.md", site: { url: "https://bank.test/" } }, { title: "Bad", url: "javascript:alert(1)", site: { url: "https://bank.test/" } }] } });
  const sites = await sites_of({ site: SHOP, hub: HUB });
  assert.deepEqual(sites.map((s) => s.id), ["the-shop", "hub", "bank"]);
  assert.deepEqual(sites[0].decks, [{ title: "How it works", url: `${SHOP}decks/how.md`, page: `${SHOP}about` }]);
  assert.deepEqual(sites[2].decks.map((d) => d.title), ["Rates"]);
});

test("a site in no network, and one whose index is away, still lists its own", async () => {
  web({ [`${SHOP}mnd.json`]: mnd });
  assert.equal((await sites_of({ site: SHOP })).length, 1);
  assert.equal((await sites_of({ site: SHOP, hub: HUB })).length, 1);
  assert.deepEqual(await sites_of({}), []);
  assert.equal(id_of("  DRL-Similarity: Two "), "drl-similarity-two");
});

test("the library says which site is this one, and shows each kind under its title", () => {
  const drawn = (at) => renderToStaticMarkup(createElement(Library, { shelves: [{ id: "a", title: "A", url: SHOP }, { id: "b", title: "B", url: HUB }], own: "a", at, unit: ["diagram", "diagrams"], title: "Diagrams",
    items: [{ id: "x", title: "How A works", art: "<svg/>" }], groups: [{ title: "Components", items: [{ id: "y", title: "Till", mark: "<svg/>" }] }, { title: "Nothing", items: [] }], onShelf() {}, onOpen() {} }));
  const page = drawn("a");
  assert.match(page, /This site.*aria-current="true".*Linked sites/);
  // The reader is on the first already
  assert.match(page, /1 diagram</);
  assert.doesNotMatch(page, /Go to the/);
  assert.match(drawn("b"), /Go to the B site/);
  assert.match(page, /<h2>Diagrams<.*How A works.*<h2>Components<.*Till/);
  assert.doesNotMatch(page, /Nothing/);
});

test("a site says which images and diagrams its pages show; what has no address or no cards is left out", async () => {
  web({ [`${SHOP}mnd.json`]: { ...mnd, system: "/system.json", media: [{ kind: "image", title: "Desk", url: "/_assets/desk.jpg", page: "/about", on: "About" }, { kind: "image", title: "Bad", url: "javascript:alert(1)" },
    { kind: "diagram", title: "Flow", shows: { layout: "flow" } }, { kind: "film", title: "Film", url: "/a.mp4" }] } });
  assert.deepEqual(await media_at(SHOP), [{ kind: "image", title: "Desk", url: `${SHOP}_assets/desk.jpg`, page: `${SHOP}about`, on: "About" },
    { kind: "diagram", title: "Flow", system: `${SHOP}system.json`, shows: { layout: "flow" } }]);
  assert.deepEqual(await media_at(HUB), []);
});

test("things with a picture and an icon show both, and each kind is counted", () => {
  const page = renderToStaticMarkup(createElement(Library, { shelves: [{ id: "a", title: "A" }], at: "a", unit: ["presentation", "presentations"], items: [], title: "Presentations",
    groups: [{ title: "Images", items: [{ id: "images#1", title: "Desk", mark: "<svg/>", art: "<img>" }] }], onShelf() {}, onOpen() {} }));
  assert.match(page, /<span>1 image</);
  assert.doesNotMatch(page, /presentation/i);
  assert.match(page, /mnd-library-mark.*mnd-library-art.*Desk/);
});
