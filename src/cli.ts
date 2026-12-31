/** The mndmap command: check a deck (a YAML deck, or a Markdown page), or write it out for a site.
 *
 *    mndmap check <deck>               every problem, by its place; exits 1 when there are any
 *    mndmap new [<story>] [<page.md>] [--title <title>] [--system <system.json or a site>]
 *        a page to start from, that plays at once; with a system, filled from its cards; the stories, when none is named
 *    mndmap page <page.md> <out> [--assets <dir>]
 *        the page as a site reads it, each ```mndmap block drawn as its still
 *    mndmap pages <deck> <out> [--route /path] [--assets <dir>] [--player <Component>]
 *        the deck's pages into <out>, and its stills and the deck itself into <dir> (default
 *        <out>/_assets; a site copies only its content root's); --route is <out>'s address in the
 *        site, for links; --player writes MDX pages that also play it through `@site/<Component>`
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { gather, type Get } from "./cards/files";
import { DeckError, read } from "./deck";
import { readPage } from "./page";
import { drawn, pages } from "./pages";
import { parsed } from "./cards/system";
import { story, TEMPLATES } from "./story";


const USAGE = "usage: mndmap check <deck>\n"
  + "       mndmap new [<story>] [<page.md>] [--title <title>] [--system <system.json or a site>]\n"
  + "       mndmap page <page.md> <out> [--assets <dir>]\n"
  + "       mndmap pages <deck> <out> [--route /path] [--assets <dir>] [--player <Component>]";


/** A deck's name, from its file's. */
function named(path: string): string {
  return basename(path).replace(/(\.deck)?\.(ya?ml|md)$/, "");
}


/** A card's file on this disk, or a site's address. */
const got: Get = async (url) => {
  if (url.startsWith("file:")) return existsSync(fileURLToPath(url)) ? readFileSync(fileURLToPath(url), "utf8") : null;
  const r = await fetch(url).catch(() => null);
  return r?.ok ? r.text() : null;
};


/** The cards the page at `path` names. */
const cards = (path: string) => gather(readFileSync(path, "utf8"), pathToFileURL(resolve(path)).href, undefined, got);


/** The deck at `path` (a Markdown page by its `.md`), or its problems printed and the command ended. */
async function load(path: string) {
  try {
    const text = readFileSync(path, "utf8");
    return path.endsWith(".md") ? readPage(text, await cards(path)) : read(text);
  } catch (e) {
    if (!(e instanceof DeckError)) throw e;
    for (const problem of e.problems) console.error(`${path}: ${problem}`);
    process.exit(1);
  }
}


/** Write the page at `path` as a site reads it into `out`, its stills into `assets`. */
async function draw(path: string, out: string, assets?: string) {
  await load(path);
  save(drawn(readFileSync(path, "utf8"), named(path), await cards(path)), out, assets);
}


/** Write `deck`'s pages into `out`, and its stills with the deck file (for full-screen play) into
 *  `assets`. */
async function write(path: string, out: string, options: { route?: string; assets?: string; player?: string }) {
  const name = named(path);
  const files = pages(await load(path), name, options);
  files.set(`_assets/${name}${path.endsWith(".md") ? ".md" : ".deck.yaml"}`, readFileSync(path, "utf8"));
  save(files, out, options.assets);
}


/** Write a story to start from into `out` (printed, when not given), or list them. */
async function begin(id?: string, out?: string) {
  if (!id) return void console.log(TEMPLATES.map((t) => `${t.id.padEnd(10)}${t.name}. ${t.why}`).join("\n"));
  if (out && existsSync(out)) stop(`${out} is there already`);
  const at = option("system");
  const web = !!at && /^https?:/.test(at);
  const file = !at ? "" : /\.json$/.test(at) ? at : web ? `${at.replace(/\/*$/, "")}/system.json` : join(at, "system.json");
  const system = file ? parsed(await got(web ? file : pathToFileURL(resolve(file)).href) ?? "") : undefined;
  if (system === null) stop(`${file} holds no system`);
  // A system on this disk is named from the page's own folder
  const source = !file || web ? file : relative(dirname(resolve(out ?? "page.md")), resolve(file)).split("\\").join("/");
  try {
    const text = story(id, { title: option("title"), ...(system && { system, source }) });
    if (!out) return void process.stdout.write(text);
    mkdirSync(dirname(resolve(out)), { recursive: true });
    writeFileSync(out, text);
    console.log(`${out}: ${TEMPLATES.find((t) => t.id === id)!.name}. Open it in the player and press Edit; each slide has a note saying what goes there`);
  } catch (e) { stop((e as Error).message); }
}


function stop(why: string): never {
  console.error(why);
  process.exit(1);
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
  options: { route: { type: "string" }, assets: { type: "string" }, player: { type: "string" }, title: { type: "string" }, system: { type: "string" } },
});
const option = (key: string) => typeof values[key] === "string" ? values[key] as string : undefined;

async function main() {
  if (command === "check" && path) {
    const deck = await load(path);
    console.log(`${path}: ${deck.slides.length} slides, no problems`);
  } else if (command === "new") {
    await begin(path, out);
  } else if (command === "page" && path?.endsWith(".md") && out) {
    await draw(path, out, option("assets"));
  } else if (command === "pages" && path && out) {
    await write(path, out, { route: option("route"), assets: option("assets"), player: option("player") });
  } else {
    console.error(USAGE);
    process.exit(2);
  }
}

void main();
