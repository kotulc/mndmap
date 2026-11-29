/** A build: the content folder copied to `out` with every diagram fence drawn in its page, each
 *  diagram's own page and the gallery written under the assets folder. With a `toggle`, every page
 *  also carries a cards view: the component atop it, the site's deck beside the assets. A site
 *  build then reads `out` as its content, as it would any markdown. */

import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { drawing } from "./cards.js";
import type { Config } from "./config.js";
import { DECK_CSS } from "./deck-style.js";
import { diagrams, type Diagram, type Skipped } from "./diagrams.js";
import { swap } from "./fences.js";
import { href, published, type Link } from "./links.js";
import { gallery, inline, page, site_page } from "./pages.js";
import { identity } from "./render/theme.js";
import { site_deck } from "./site-deck.js";
import { scan, type Page, type Site } from "./site.js";


/** What a build found: the site, its diagrams, fences left as written, and links naming nothing. */
export type Report = {
  site: Site; found: Diagram[]; skipped: Skipped[];
  broken: { diagram: Diagram; node: string; link: Extract<Link, { kind: "broken" }> }[];
};

/** The file a build leaves in `out`, so the next build knows the folder is its own to replace. */
const MARK = ".mndmap";


/** Read the content and its diagrams without writing anything. */
export async function inspect(config: Config): Promise<Report> {
  const site = scan(config.content, config.title, config.exclude);
  const { found, skipped } = await diagrams(site, config);
  const broken = found.flatMap((diagram) => diagram.links
    .filter((l): l is { node: string; link: Extract<Link, { kind: "broken" }> } => l.link.kind === "broken")
    .map(({ node, link }) => ({ diagram, node, link })));
  return { site, found, skipped, broken };
}

/** Build `out` from the content: copy it, draw each diagram in place, write the diagram pages. */
export async function build(config: Config): Promise<Report> {
  const report = await inspect(config);
  clear(config);
  cpSync(config.content, config.out, { recursive: true, filter: (from) => basename(from) !== ".git" });
  // Marked first, so a build that fails part way still leaves a folder the next may replace
  writeFileSync(join(config.out, MARK), "Built by mndmap: this folder is replaced on every build.\n");

  // Each page's fences swapped for their drawings, in the copy; with a toggle, every page carries
  // it, and a cards fence is dropped (the cards view shows the page's cards)
  const by_page = Map.groupBy(report.found, (d) => d.page);
  for (const at of config.toggle ? report.site.pages : [...by_page.keys()]) {
    const swaps = (by_page.get(at) ?? []).map((d) => ({ fence: d.fence, with: config.toggle && d.deck ? "" : embed(d, config) }));
    const text = swap(readFileSync(at.file, "utf8"), swaps);
    writeFileSync(join(config.out, at.path), config.toggle ? toggled(text, at, config) : text);
  }

  // Every diagram's own page, the gallery over them all, and with `cards` the site as one deck
  const assets = join(config.out, ...config.assets.split("/"));
  mkdirSync(assets, { recursive: true });
  for (const d of report.found) writeFileSync(join(assets, `${d.id}.html`), page(d, config));
  writeFileSync(join(assets, "index.html"), gallery(report.found, config, report.site.title));
  if (config.cards) {
    const at = `/${config.assets}/site.html`;
    const deck = site_deck(report.site, config, at, drawings(report.found, config, at));
    writeFileSync(join(assets, "site.html"), site_page(deck, config));
  }
  if (config.toggle) await views(report, config, assets);
  return report;
}


/** A diagram as its page carries it: the drawing inline, or a frame on its own page. */
function embed(d: Diagram, config: Config): string {
  const from = published(d.page.url, config.urls);
  if (d.mode === "static") return inline(d.draw(from), config);
  const { height } = d.draw(from);
  const src = `${href(from, `/${config.assets}/${d.id}.html`, config.urls)}?embed`;
  const room = d.deck ? d.deck.height : d.kind === "map" ? height + 40 : height + 8;
  return `<iframe src="${src}" title="${d.title.replace(/"/g, "&quot;")}" width="100%" height="${room}"`
    + ` loading="lazy" frameBorder="0"></iframe>`;
}

/** The page with the toggle atop it, after any frontmatter: the component imported (its path from
 *  the page) and placed, told where the assets are and the page's card in the site's deck. */
function toggled(text: string, page: Page, config: Config): string {
  const component = "../".repeat(page.path.split("/").length - 1) + config.toggle;
  const assets = href(published(page.url, config.urls), `/${config.assets}`, config.urls);
  const head = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text)?.[0] ?? "";
  return `${head}\nimport CardsView from "${component}"\n\n<CardsView assets="${assets}" page="${page.url}" />\n\n`
    + text.slice(head.length);
}

/** Each page's flowcharts and site maps drawn from `from`, by fence, for its cards. */
function drawings(found: Diagram[], config: Config, from: string): (page: Page) => Map<string, string> {
  const by_page = Map.groupBy(found.filter((d) => d.kind !== "deck"), (d) => d.page);
  return (page) => new Map((by_page.get(page) ?? [])
    .map((d) => [drawing(d.fence.lang, d.fence.body), inline(d.draw(from), config)]));
}

/** What the cards views load: the script, the styles (the host sets the colours) and the site's
 *  deck, `site.json`, its links from the site's root (`base`, else `/`) so it reads the same from
 *  every page. */
async function views(report: Report, config: Config, assets: string) {
  copyFileSync(new URL("./runtime.js", import.meta.url), join(assets, "runtime.js"));
  const eyebrow = ".mm-hosted .mm-eyebrow{color:var(--mm-dim);font-size:11px;letter-spacing:.14em;text-transform:uppercase}";
  writeFileSync(join(assets, "cards.css"), identity(".mm-hosted") + eyebrow + DECK_CSS);
  const rooted = { ...config, urls: { ...config.urls, base: config.urls.base ?? "/" } };
  const { found } = await diagrams(report.site, rooted);
  const deck = site_deck(report.site, rooted, "/", drawings(found, rooted, "/"));
  writeFileSync(join(assets, "site.json"), JSON.stringify(deck));
}

/** Empty `out` for a build, refusing a folder a build did not make or the content itself. */
function clear(config: Config) {
  const inside = relative(config.content, config.out);
  if (!inside || (!inside.startsWith("..") && !isAbsolute(inside))) {
    throw new Error(`out (${config.out}) must not be the content folder or inside it`);
  }
  if (existsSync(config.out) && readdirSync(config.out).length && !existsSync(join(config.out, MARK))) {
    throw new Error(`out (${config.out}) holds files mndmap did not write; empty it or pick another folder`);
  }
  // Retried: on Windows a file another process has open briefly can fail the removal part way
  rmSync(config.out, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  mkdirSync(dirname(config.out), { recursive: true });
}
