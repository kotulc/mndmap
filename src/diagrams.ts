/** The diagrams a site's pages ask for. Each fence becomes a diagram that can be drawn from any
 *  published location, since its links are relative to where it lands: inline in its page, or on
 *  its own page under the assets folder.
 *
 *  | Fence | Draws |
 *  |---|---|
 *  | ```` ```mermaid ```` (a flowchart) | the flow, its `click` lines linking nodes to pages |
 *
 *  Other Mermaid diagrams are left as they are written, for the site to render. */

import { readFileSync } from "node:fs";
import type { Config, Mode } from "./config.js";
import { fences, type Fence } from "./fences.js";
import { draw as draw_flow } from "./flow.js";
import { published, resolve, type Link } from "./links.js";
import { flow as read_flow, kind } from "./mermaid.js";
import type { Page, Site } from "./site.js";


/** A drawing and its size. */
export type Drawing = { svg: string; width: number; height: number };

/** One diagram: where it was asked for, how it is placed, what it links to, and how to draw it. */
export type Diagram = {
  id: string; kind: "flow"; title: string; page: Page; fence: Fence; mode: Mode;
  links: { node: string; link: Link }[];
  draw: (from: string) => Drawing;
};

/** A fence left as written, and why. */
export type Skipped = { page: Page; fence: Fence; reason: string };


/** Every diagram fence in the site, read and ready to draw. */
export async function diagrams(site: Site, config: Config): Promise<{ found: Diagram[]; skipped: Skipped[] }> {
  const found: Diagram[] = [];
  const skipped: Skipped[] = [];
  for (const page of site.pages) {
    const text = readFileSync(page.file, "utf8");
    const stem = page.path.replace(/\.mdx?$/i, "").replace(/[^\w]+/g, "-").toLowerCase();
    let n = 0;
    for (const fence of fences(text)) {
      // Only flowcharts are drawn here; other Mermaid diagrams stay for the site to render
      const type = fence.lang === "mermaid" ? await kind(fence.body) : fence.lang;
      if (type !== "flowchart-v2" && type !== "flowchart") {
        skipped.push({ page, fence, reason: type ? `${type} is drawn by the site` : "does not parse" });
        continue;
      }
      const mode = (["static", "interactive"] as const).find((m) => fence.options.includes(m)) ?? config.mode;
      const asked = { id: `${stem}-${++n}`, page, fence, mode, title: heading(text, fence.line) ?? page.title };
      found.push(await flow(site, config, asked));
    }
  }
  return { found, skipped };
}


/** What every diagram is told about where it was asked for. */
type Asked = { id: string; page: Page; fence: Fence; mode: Mode; title: string };

/** The folder colour a linked page wears: its top-level folder's place, or 0 at the top. */
function hues(site: Site): (link: Link) => number {
  const tops = [...new Set(site.pages.map((p) => p.dir.split("/")[1]).filter((s) => s))];
  return (link) => (link.kind === "page" ? tops.indexOf(link.page.dir.split("/")[1] ?? "") + 1 : 0);
}

/** The nearest heading above a line, outside code fences, as a diagram's title. */
function heading(text: string, line: number): string | undefined {
  let fenced = false;
  let found: string | undefined;
  for (const l of text.split("\n").slice(0, line - 1)) {
    if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
    const head = !fenced && /^#{1,6}\s+(.+?)\s*#*$/.exec(l)?.[1];
    if (head) found = head.replace(/[`*_]/g, "");
  }
  return found;
}

/** A flowchart fence as a diagram: its nodes' links resolved wherever it is drawn. */
async function flow(site: Site, config: Config, asked: Asked): Promise<Diagram> {
  const graph = await read_flow(asked.fence.body);
  const hue = hues(site);
  const linked = (from: string) => new Map(graph.nodes.filter((n) => n.ref)
    .map((n) => [n.id, resolve(site, n.ref!, from, config.urls)] as const));
  const here = linked(published(asked.page.url, config.urls));
  return {
    ...asked, kind: "flow", title: graph.title || asked.title,
    links: [...here].map(([node, link]) => ({ node, link })),
    draw: (from) => draw_flow(graph, linked(from), hue, asked.id),
  };
}

