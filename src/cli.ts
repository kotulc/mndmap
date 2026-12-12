/** The mndmap command: check a deck (a YAML deck, or a Markdown page), or write it out for a site.
 *
 *    mndmap check <deck>               every problem, by its place; exits 1 when there are any
 *    mndmap page <page.md> <out> [--assets <dir>]
 *        the page as a site reads it, each ```mndmap block drawn as its still
 *    mndmap pages <deck> <out> [--route /path] [--assets <dir>] [--player <Component>]
 *        the deck's pages into <out>, and its stills and the deck itself into <dir> (default
 *        <out>/_assets; a site copies only its content root's); --route is <out>'s address in the
 *        site, for links; --player writes MDX pages that also play it through `@site/<Component>`
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { DeckError, read } from "./deck";
import { readPage } from "./page";
import { drawn, pages } from "./pages";


const USAGE = "usage: mndmap check <deck>\n"
  + "       mndmap page <page.md> <out> [--assets <dir>]\n"
  + "       mndmap pages <deck> <out> [--route /path] [--assets <dir>] [--player <Component>]";


/** A deck's name, from its file's. */
function named(path: string): string {
  return basename(path).replace(/(\.deck)?\.(ya?ml|md)$/, "");
}


/** The deck at `path` (a Markdown page by its `.md`), or its problems printed and the command ended. */
function load(path: string) {
  try {
    const text = readFileSync(path, "utf8");
    return path.endsWith(".md") ? readPage(text) : read(text);
  } catch (e) {
    if (!(e instanceof DeckError)) throw e;
    for (const problem of e.problems) console.error(`${path}: ${problem}`);
    process.exit(1);
  }
}


/** Write the page at `path` as a site reads it into `out`, its stills into `assets`. */
function draw(path: string, out: string, assets?: string) {
  load(path);
  save(drawn(readFileSync(path, "utf8"), named(path)), out, assets);
}


/** Write `deck`'s pages into `out`, and its stills with the deck file (for full-screen play) into
 *  `assets`. */
function write(path: string, out: string, options: { route?: string; assets?: string; player?: string }) {
  const name = named(path);
  const files = pages(load(path), name, options);
  files.set(`_assets/${name}${path.endsWith(".md") ? ".md" : ".deck.yaml"}`, readFileSync(path, "utf8"));
  save(files, out, options.assets);
}


/** Write `files` into `out`, those under `_assets/` into `assets` (default `<out>/_assets`). */
function save(files: Map<string, string>, out: string, assets?: string) {
  for (const [file, text] of files) {
    const to = file.startsWith("_assets/") ? join(assets ?? join(out, "_assets"), file.slice(8)) : join(out, file);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, text);
  }
  console.log(`${out}: ${files.size} files`);
}


const { positionals: [command, path, out], values } = parseArgs({
  allowPositionals: true, strict: false,
  options: { route: { type: "string" }, assets: { type: "string" }, player: { type: "string" } },
});
const option = (key: string) => typeof values[key] === "string" ? values[key] as string : undefined;
if (command === "check" && path) {
  const deck = load(path);
  console.log(`${path}: ${deck.slides.length} slides, no problems`);
} else if (command === "page" && path?.endsWith(".md") && out) {
  draw(path, out, option("assets"));
} else if (command === "pages" && path && out) {
  write(path, out, { route: option("route"), assets: option("assets"), player: option("player") });
} else {
  console.error(USAGE);
  process.exit(2);
}
