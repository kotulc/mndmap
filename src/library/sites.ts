/** The sites a library lists and what is on each: the site holding the app, first, then the rest of its network.
 *  A site says what it has in its `mnd.json`; the network's index has the sites and their presentations (`api/network`, `api/charts`). */

export type Listed = { title: string; text?: string; url: string; page?: string };
/** An image or a diagram on a site's page (`page`, called `on`): an image by its `url`, a diagram by what it `shows` of the site's `system`. */
export type Medium = { title: string; text?: string; page?: string; on?: string } & ({ kind: "image"; url: string } | { kind: "diagram"; system: string; shows: Record<string, unknown> });
export type Site = { id: string; title: string; text?: string; url: string; icon?: string; decks: Listed[] };

const SOON = 6000;
type Said = Record<string, unknown>;

const text = (v: unknown): string | undefined => typeof v === "string" && v.trim() ? v.trim() : undefined;
const list = (v: unknown): Said[] => Array.isArray(v) ? v.filter((x): x is Said => !!x && typeof x === "object") : [];
/** An address on the web, whole; one from `/` is from the root of the site at `base`. */
function whole(v: unknown, base: string): string | undefined {
  if (!text(v)) return undefined;
  try { const at = new URL(/^\/(?!\/)/.test(v as string) ? (v as string).slice(1) : v as string, base); return /^https?:$/.test(at.protocol) ? at.href : undefined; } catch { return undefined; }
}

async function asked(at: string): Promise<Said | null> {
  const got = await fetch(at, { signal: AbortSignal.timeout(SOON) }).then((r) => r.ok ? r.json() as unknown : null).catch(() => null);
  return got && typeof got === "object" ? got as Said : null;
}

/** A site's name, as its card and its folder have it. */
export const id_of = (title: string): string => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

const decks_of = (charts: unknown, base: string): Listed[] => list(charts).flatMap((c) => {
  const url = whole(c["url"], base), title = text(c["title"]);
  return url && title ? [{ title, url, ...(text(c["text"]) && { text: text(c["text"])! }), ...(whole(c["page"], base) && { page: whole(c["page"], base)! }) }] : [];
});

/** What a site says of itself. */
export async function site_at(site: string): Promise<Site | null> {
  const said = await asked(new URL("mnd.json", site).href);
  const title = text(said?.["title"]);
  if (!said || !title) return null;
  const icon = whole(said["icon"], site);
  return { id: id_of(title), title, url: site, ...(text(said["description"]) && { text: text(said["description"])! }), ...(icon && { icon }), decks: decks_of(said["charts"], site) };
}

/** The images and diagrams on the pages of the site at `site`, as it says itself; none when it says nothing. */
export async function media_at(site: string): Promise<Medium[]> {
  const said = await asked(new URL("mnd.json", site).href);
  const system = whole(said?.["system"], site);
  return list(said?.["media"]).flatMap((m): Medium[] => {
    const title = text(m["title"]), url = whole(m["url"], site), page = whole(m["page"], site), shows = m["shows"];
    if (!title) return [];
    const own = { title, ...(text(m["text"]) && { text: text(m["text"])! }), ...(page && { page }), ...(text(m["on"]) && { on: text(m["on"])! }) };
    if (m["kind"] === "image" && url) return [{ kind: "image", ...own, url }];
    return m["kind"] === "diagram" && system && shows && typeof shows === "object" ? [{ kind: "diagram", ...own, system, shows: shows as Record<string, unknown> }] : [];
  });
}

/** Every site there is to look in, the one at `site` first; the rest are the network's at `hub`, when it answers. */
export async function sites_of({ site, hub }: { site?: string; hub?: string }): Promise<Site[]> {
  const [own, network, charts] = await Promise.all([site ? site_at(site) : null, ...(hub ? ["api/network", "api/charts?limit=200"].map((p) => asked(new URL(p, hub).href)) : [null, null])]);
  const all = list(charts?.["charts"]);
  const others = list(network?.["sites"]).flatMap((s): (Site & { home: boolean })[] => {
    const url = whole(s["url"], hub!), title = text(s["title"]);
    if (!url || !title || url === own?.url) return [];
    const icon = whole(s["icon"], url);
    return [{ id: id_of(title), title, url, home: s["kind"] === "home", ...(text(s["description"]) && { text: text(s["description"])! }), ...(icon && { icon }), decks: decks_of(all.filter((c) => (c["site"] as Said | undefined)?.["url"] === url), url) }];
  });
  return [...(own ? [own] : []), ...others.sort((a, b) => Number(b.home) - Number(a.home)).map(({ home: _, ...s }) => s)];
}
