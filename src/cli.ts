/** The mndmap command: check a deck, or write it out as pages.
 *
 *    mndmap check <deck.yaml>          every problem, by its place; exits 1 when there are any
 *    mndmap pages <deck.yaml> <out> [--route /path] [--assets <dir>] [--player <Component>]
 *        the deck's pages into <out>, and its stills and the deck itself into <dir> (default
 *        <out>/_assets; a site copies only its content root's); --route is <out>'s address in the
 *        site, for links; --player writes MDX pages that also play it through `@site/<Component>`
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { DeckError, read } from "./deck";
import { pages } from "./pages";


const USAGE = "usage: mndmap check <deck.yaml>\n"
  + "       mndmap pages <deck.yaml> <out> [--route /path] [--assets <dir>] [--player <Component>]";


/** The deck at `path`, or its problems printed and the command ended. */
function load(path: string) {
  try {
    return read(readFileSync(path, "utf8"));
  } catch (e) {
    if (!(e instanceof DeckError)) throw e;
    for (const problem of e.problems) console.error(`${path}: ${problem}`);
    process.exit(1);
  }
}


/** Write `deck`'s pages into `out`, and its stills with the deck file (for full-screen play) into
 *  `assets`. */
function write(path: string, out: string, options: { route?: string; assets?: string; player?: string }) {
  const name = basename(path).replace(/(\.deck)?\.ya?ml$/, "");
  const files = pages(load(path), name, options);
  files.set(`_assets/${name}.deck.yaml`, readFileSync(path, "utf8"));
  for (const [file, text] of files) {
    const to = file.startsWith("_assets/") ? join(options.assets ?? join(out, "_assets"), file.slice(8)) : join(out, file);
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
} else if (command === "pages" && path && out) {
  write(path, out, { route: option("route"), assets: option("assets"), player: option("player") });
} else {
  console.error(USAGE);
  process.exit(2);
}
