/** A deck as pages (docs/pages.md): a Markdown folder a site builds, an overview with a section per
 *  slide and a page per slide, its body then a section per frame, each frame shown by its still. With a
 *  `player`, pages are MDX and each also plays the deck full screen through that site component. */
import type { Deck, Slide } from "./deck";
import { still } from "./still";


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
    if (slide.nodes.length) for (let step = 0; step <= slide.builds.length; step++) {
      files.set(asset(i, step), still(slide, step, `${name}-${i + 1}-${step}`, deck.drawing));
    }
  });

  // The overview: a section per slide, at its last frame; the folder is named by the deck
  files.set(`index.${ext}`, [
    ...head("Overview", `${deck.slides.length} slides`, deck.title),
    ...play(1),
    ...deck.slides.map((slide, i) => [
      `## ${slide.title} [#${page(i)}]`,
      ...(slide.nodes.length ? [image(slide.title, asset(i, slide.builds.length))] : []),
      ...(slide.text ? [slide.text] : []),
      `[Open the slide](${link(i)})`,
    ].join("\n\n")),
  ].join("\n\n") + "\n");

  // A page per slide: its body, a section per frame of its drawing, its line under its still (the
  // opening's is the page's description), then the way on
  deck.slides.forEach((slide, i) => files.set(`${page(i)}.${ext}`, [
    ...head(slide.title, slide.text),
    ...play(i + 1),
    ...(slide.body ? [slide.body.trim()] : []),
    ...(slide.nodes.length ? frames(slide) : []).map(([title, line], step) => [
      `## ${title} [#frame-${step}]`, image(line || title, asset(i, step)), ...(line && step ? [line] : []),
    ].join("\n\n")),
    i + 1 < deck.slides.length ? `[Next: ${deck.slides[i + 1]!.title}](${link(i + 1)})` : `[Back to the overview](${link()})`,
  ].join("\n\n") + "\n"));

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


/** A still, inlined so it follows the page's theme. */
function image(alt: string, path: string): string {
  return `![${alt.replace(/[[\]]/g, "")}](/${path} "inline")`;
}


/** A title as a file name: lower case, words joined by hyphens. */
function slug(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "slide";
}
