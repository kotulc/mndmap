/** **The page an app sits in** (mndsite's `layout: app`). It says on opening which site it is and which index it belongs to, and
 *  it keeps where the reader is in its own address and history, so that a reload, a link and Back all work as on any page. */

const said = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
const web = (at: string | null) => { try { return at ? new URL(at, location.href).href : undefined; } catch { return undefined; } };

/** The site the app is on, and the index of its network. */
export const held = { site: web(said.get("site")), hub: web(said.get("hub")) };
/** What the page says on opening is its own, and no part of where the reader is. */
const PAGE = ["theme", "site", "hub"];

const framed = typeof window !== "undefined" && parent !== window;
/** Whether the page keeps the steps; elsewhere they are the browser's, as for any page. */
const kept = framed && !!held.site;

/** Tell the page where the reader is. */
export function tell_place(step = false): void {
  if (!kept) return;
  const at = new URL(location.href);
  for (const name of PAGE) at.searchParams.delete(name);
  parent.postMessage({ type: "mnd:at", search: at.search, hash: at.hash, ...(step && { step }) }, location.origin);
}

/** Go to another place in the app, a step that Back takes back. */
export function step(to: URL): void {
  history[kept ? "replaceState" : "pushState"](null, "", to.href.replace(/#$/, ""));
  tell_place(true);
}

if (kept) addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.type !== "mnd:go") return;
  const to = new URL(location.href);
  const now = new URLSearchParams(location.search);
  to.search = String(e.data.search ?? "");
  for (const name of PAGE) if (now.has(name)) to.searchParams.set(name, now.get(name)!);
  to.hash = String(e.data.hash ?? "");
  history.replaceState(null, "", to.href.replace(/#$/, ""));
  dispatchEvent(new PopStateEvent("popstate"));
});
