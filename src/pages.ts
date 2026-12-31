/** A deck as pages (docs/advanced/pages.md): a Markdown folder a site builds, an overview with a section per
 *  slide and a page per slide, its body then a section per frame, each frame shown by its still. With a
 *  `player`, pages are MDX and each also plays the deck full screen through that site component. */
import type { Deck, Slide } from "./deck";
import type { Found } from "./cards/files";
import { noted } from "./figure";
import { slug } from "./markdown";
import { opens, readPage, split } from "./page";
import { still, whole } from "./still";


// The width a site's article column reads a still at (mndsite's, about 760px), and a wide figure's
// frame (mndsite's `"inline wide"`: the article less its padding, about 820px)
const COLUMN = 760;
const FRAME = 820;


/** `route`: the folder's address in the site (`/shop`), for links between its pages; `player`: the
 *  site component that plays a deck. */
export type PageOptions = { route?: string; player?: string };


/** The files of `deck`'s pages, by path in the folder: pages and `_assets/<name>/` stills. `name`
 *  names the deck in asset paths and ids; the deck file itself belongs at `_assets/<name>.deck.yaml`. */
export function pages(deck: Deck, name: string, { route = "", player }: PageOptions = {}): Map<string, string> {
  const files = new Map<string, string>();
  const page = (i: number) => `${String(i + 1).padStart(2, "0")}-${slug(deck.slides[i]!.title)}`;
  const link = (i?: number) => `${route.replace(/\/$/, "")}/${i === undefined ? "" : page(i)}`;
  const asset = (i: number, step: number) => `_assets/${name}/${page(i)}-${step}.svg`;
  const ext = player ? "mdx" : "md";
  const play = (start: number) => player ? [`<${player} src="/_assets/${name}.deck.yaml" start={${start}} />`] : [];
  const head = (title: string, description: string, folder?: string) => [
    front(title, description, folder), ...(player ? [`import ${player} from '@site/${player}'`] : []), `# ${title}`,
  ];

  // Every frame's still, for slides that draw
  deck.slides.forEach((slide, i) => {
    if (slide.nodes.length && !slide.figure) for (let step = 0; step <= slide.builds.length; step++) {
      files.set(asset(i, step), still(slide, step, `${name}-${i + 1}-${step}`, deck.drawing));
    }
  });

  // The overview: a section per slide, at its last frame; the folder is named by the deck
  files.set(`index.${ext}`, [
    ...head("Overview", `${deck.slides.length} slides`, deck.title),
    ...play(1),
    ...deck.slides.map((slide, i) => [
      `## ${slide.title} [#${page(i)}]`,
      ...(slide.figure ? [seen(slide)] : slide.nodes.length ? [image(slide.title, asset(i, slide.builds.length))] : []),
      ...(slide.text ? [slide.text] : []),
      `[Open the slide](${link(i)})`,
    ].join("\n\n")),
  ].join("\n\n") + "\n");

  // A page per slide: its body, a section per frame of its drawing, its line under its still (the
  // opening's is the page's description), then the way on
  deck.slides.forEach((slide, i) => files.set(`${page(i)}.${ext}`, [
    ...head(slide.title, slide.text),
    ...play(i + 1),
    ...(slide.figure ? [seen(slide)] : []),
    ...(slide.body ? [slide.body.trim()] : []),
    ...(slide.nodes.length && !slide.figure ? frames(slide) : []).map(([title, line], step) => [
      `## ${title} [#frame-${step}]`, image(line || title, asset(i, step)), ...(line && step ? [line] : []),
    ].join("\n\n")),
    i + 1 < deck.slides.length ? `[Next: ${deck.slides[i + 1]!.title}](${link(i + 1)})` : `[Back to the overview](${link()})`,
  ].join("\n\n") + "\n"));

  return even(files);
}


/** A Markdown page as a site reads it, its drawings drawn: each ```mndmap block in its place
 *  becomes its section's still at the last frame, the deck's drawing (before any section) a still
 *  of the whole; the rest of the page is kept as written. Files by path, as `pages` gives them. */
export function drawn(text: string, name: string, found?: Found): Map<string, string> {
  const deck = readPage(text, found);
  const page = split(text);
  const { front, parts, drawing, tokens } = page;
  const files = new Map<string, string>();
  const shift = opens(page) ? 1 : 0;

  // Each block's still, by its token
  const stills = new Map<unknown, string>();
  const figure = (key: unknown, slide: Slide, at: string) => {
    // A picture is the page's own already; its block becomes its notes
    if (slide.figure) return void stills.set(key, noted(slide.figure));
    const path = `_assets/${name}/${at}.svg`;
    files.set(path, whole(slide, `${name}-${at}`, deck.drawing));
    stills.set(key, image(slide.title, path));
  };
  if (drawing) figure(drawing, { ...deck.drawing, title: deck.title, text: "", body: "", use: false, builds: [], focus: [], hues: "group", transition: "morph" }, "drawing");
  parts.forEach((p, i) => { if (p.block) figure(p.block, deck.slides[i + shift]!, `${String(i + 1).padStart(2, "0")}-${slug(p.title)}`); });

  files.set(`${name}.md`, front + tokens.map((t) => stills.has(t) ? `${stills.get(t)}\n` : t.raw).join(""));
  return even(files);
}


/** `files` with their stills sized as one: all drawn at the scale that fits the widest in a wide
 *  frame (none grown past their own size), each a share of the column; a still too wide for the
 *  column is marked wide and fills the frame. Text then reads at one size on a page, within the
 *  frame's 12% over the column. */
function even(files: Map<string, string>): Map<string, string> {
  const SIZE = /^(<svg[^>]*?) width="(\d+)" height="\d+"/;
  const svgs = [...files].filter(([path]) => path.endsWith(".svg"));
  const widest = Math.max(...svgs.map(([, svg]) => Number(SIZE.exec(svg)?.[2] ?? 0)));
  const scale = Math.min(1, FRAME / widest);
  const wide: string[] = [];
  for (const [path, svg] of svgs) {
    const w = Number(SIZE.exec(svg)?.[2] ?? 0) * scale;
    if (w > COLUMN) wide.push(path);
    files.set(path, svg.replace(SIZE, (_, head) => `${head} width="${(Math.min(w, COLUMN) / COLUMN * 100).toFixed(1)}%"`));
  }

  // The pages' links to wide stills ask for the frame
  for (const [path, text] of files) {
    if (!/\.mdx?$/.test(path)) continue;
    files.set(path, wide.reduce((t, still) => t.replaceAll(`(/${still} "inline")`, `(/${still} "inline wide")`), text));
  }
  return files;
}


/** Each frame of `slide`: a short heading and its line. */
function frames(slide: Slide): [string, string][] {
  return [["Opening", slide.text], ...slide.builds.map((b, i): [string, string] => [`Step ${i + 1}`, b.text])];
}


/** A page's frontmatter; `folder` names the folder an index page heads. */
function front(title: string, description: string, folder?: string): string {
  const quote = (s: string) => JSON.stringify(s);
  return ["---", `title: ${quote(title)}`, ...(description ? [`description: ${quote(description)}`] : []),
    ...(folder ? [`folder_title: ${quote(folder)}`] : []), "---"].join("\n");
}


/** A figure's picture, as the page's own; one with an older picture has both, the older first. */
function seen({ figure, title }: Slide): string {
  const { alt, src, before, names = ["Before", "After"] } = figure!;
  const shown = (said: string, at: string) => `![${said.replace(/[[\]]/g, "")}](${at})`;
  return before ? [shown(`${names[0]}: ${alt || title}`, before), shown(`${names[1]}: ${alt || title}`, src)].join("\n\n") : shown(alt || title, src);
}


/** A still, inlined so it follows the page's theme. */
function image(alt: string, path: string): string {
  return `![${alt.replace(/[[\]]/g, "")}](/${path} "inline")`;
}
