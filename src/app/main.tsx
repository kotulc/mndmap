/** The app: a library of the presentations, diagrams, charts and images there are, on the site that holds it and on those
 *  linked to it, and the player for the one opened. The address says where the reader is: `?deck=<url>` a deck (a YAML deck,
 *  or a Markdown page by its `.md`), `?media=images` all of a kind on a site (`media.ts`), `#3` the slide of either,
 *  `?at=<site>` another site's shelf, and nothing the library. Decks are written in their files,
 *  never here. A deck that does not read shows its problems. */
import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { DeckError, type Deck } from "../deck";
import { Library, media_at, sites_of, type Group, type Medium, type Site } from "../library";
import type { Crumb } from "../player/Bar";
import { Player } from "../player/Player";
import { Problems } from "../player/Problems";
import { deck_of, source, type Source } from "../source";
import { picture, placed } from "../cover";
import { gather, type Found } from "../cards/files";
import { escape } from "../markdown";
import { drawn, icon, ink } from "../glyphs";
import { whole } from "../still";
import { charts, diagrams, images, is_kind, KINDS, type Kind } from "./media";
import { held, step, tell_place } from "../library/page";
import { follow_host } from "./host";
import sample from "../../samples/mndmap/deck.md?url";
import "../../samples/mndmap/player.png";
import "../theme.css";
import "../style.css";
import "../library/library.css";
import "./app.css";


/** Standing alone, the app has the one deck it comes with. */
const SAMPLE: Site = { id: "sample", title: "Sample", text: "Opened with no site around it, the app has this one to show", url: "", decks: [{ title: "Presentations that move", text: "How a page of writing becomes slides, shown in slides", url: new URL(sample, location.href).href }] };
const UNIT = ["presentation", "presentations"] as const;

/** Where the address says the reader is. */
const place_of = () => { const at = new URLSearchParams(location.search); const media = at.get("media"); return { deck: at.get("deck"), at: at.get("at"), media: is_kind(media) ? media : null }; };

/** Each deck read once, whoever asks. */
const read = new Map<string, Promise<Deck>>();
function deck_at(url: string): Promise<Deck> {
  const at = new URL(url, location.href);
  if (!read.has(at.href)) {
    // A host that answers a missing file with its own page has no deck there either
    const got = fetch(at).then((r) => r.ok && !r.headers.get("content-type")?.includes("html") ? r.text() : Promise.reject(new DeckError([`${url}: not found`])))
      .then((text) => start(source(text, at.pathname.split("/").at(-1)!), at.href));
    got.catch(() => read.delete(at.href));
    read.set(at.href, got);
  }
  return read.get(at.href)!;
}

/** A source read, and the cards its slides name, to be shown; throws a DeckError listing every problem found. */
async function start(from: Source, base: string): Promise<Deck> {
  const found: Found = from.page ? await gather(from.text, base) : new Map();
  return placed(deck_of(from, found), base);
}


// Open a file: its icon, 16 by 16
const OPEN = "M2 13V3h4l1.5 2H14v8zM8 11.5v-4M6 9l2-2 2 2";


function App() {
  const [spot, setSpot] = useState(place_of);
  const [sites, setSites] = useState<Site[]>();
  // The deck shown, and the address it is from; a file opened has none
  const [shown, setShown] = useState<{ deck: Deck; url: string | null; opened: number }>();
  const [problems, setProblems] = useState<string[]>();
  const [arts, setArts] = useState<ReadonlyMap<string, { art: string; slides?: number }>>(new Map());
  // What each site says is on its pages, and the decks made of that, by site and kind
  const [media, setMedia] = useState<ReadonlyMap<string, Medium[]>>(new Map());
  const [kinds, setKinds] = useState<ReadonlyMap<string, Partial<Record<Kind, Deck>>>>(new Map());
  const field = useRef<HTMLInputElement>(null);
  const opened = useRef(0);
  const fail = (e: Error) => setProblems(e instanceof DeckError ? e.problems : [e.message]);

  useEffect(() => { void sites_of(held).then((all) => {
    setSites(all.length ? all : [SAMPLE]);
    // Each as it answers, so a slow site holds up no other
    for (const s of all) void media_at(s.url).then((got) => setMedia((was) => new Map(was).set(s.id, got)));
  }); }, []);

  // Back and forward, and a step of the way here
  useEffect(() => {
    const back = () => { setProblems(undefined); setSpot(place_of()); };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, []);
  const go = useCallback((say: { deck?: string; at?: string; media?: Kind }, slide?: number) => {
    const to = new URL(location.href);
    for (const name of ["deck", "at", "media"] as const) if (say[name]) to.searchParams.set(name, say[name]!); else to.searchParams.delete(name);
    to.hash = slide ? String(slide) : "";
    step(to);
    setProblems(undefined);
    setSpot(place_of());
  }, []);

  // The deck the address names
  useEffect(() => {
    if (!spot.deck) { if (!spot.media) setShown(undefined); return; }
    if (shown?.url === spot.deck) return;
    let live = true;
    deck_at(spot.deck).then((deck) => { if (live) setShown({ deck, url: spot.deck, opened: ++opened.current }); }).catch((e: Error) => { if (live) fail(e); });
    return () => { live = false; };
  }, [spot.deck, spot.media]);

  useEffect(() => { tell_place(); }, [spot, shown]);
  useEffect(() => { document.title = shown?.deck.title ?? "MndMap"; }, [shown]);

  const own = held.site ? sites?.[0]?.id : undefined;
  const here = sites?.find((s) => s.id === spot.at) ?? sites?.[0];
  const holder = spot.media ? here : shown?.url ? sites?.find((s) => s.decks.some((d) => d.url === new URL(shown.url!, location.href).href)) : undefined;
  // A site with nothing to show is on no shelf, but the one holding the app
  const shelves = sites?.filter((s) => s.id === own || s.decks.length || media.get(s.id)?.length);

  // The kinds of the site picked: what its pages show, and the charts its decks hold
  const said = here && media.get(here.id);
  useEffect(() => {
    if (shown && !spot.media || spot.deck || !here) return;
    let live = true;
    const put = (kind: Kind, deck?: Deck) => { if (live && deck) setKinds((all) => new Map(all).set(here.id, { ...all.get(here.id), [kind]: deck })); };
    const had = kinds.get(here.id);
    if (said && !had?.images) put("images", images(said));
    if (said && !had?.diagrams) void diagrams(said).then((deck) => put("diagrams", deck));
    if (!had?.charts) void Promise.all(here.decks.map((d) => deck_at(d.url).then((deck) => [{ deck, ...(d.page && { page: d.page }) }], () => []))).then((all) => put("charts", charts(all.flat())));
    return () => { live = false; };
  }, [here, said, shown, spot.deck, spot.media]);

  // One of a kind opened, its deck all of them
  const kind = here && spot.media ? kinds.get(here.id)?.[spot.media] : undefined;
  useEffect(() => { if (kind) setShown({ deck: kind, url: `${here!.id}/${spot.media}`, opened: ++opened.current }); }, [kind]);

  // Each picture is of the deck itself, drawn once it is read
  useEffect(() => {
    if (shown || spot.deck || !here) return;
    let live = true;
    here.decks.forEach((d, i) => { if (!arts.has(d.url)) deck_at(d.url).then((deck) => ({ art: picture(deck, `art${here.id}${i}`) || `<h2>${escape(deck.title)}</h2>`, slides: deck.slides.length }), () => ({ art: "" }))
      .then((got) => { if (live) setArts((all) => new Map(all).set(d.url, got)); }); });
    return () => { live = false; };
  }, [here, shown, spot.deck]);

  // A file opened takes the place of the deck the address names
  const open = (file: File) => file.text().then((text) => start(source(text, file.name), location.href)).then((deck) => {
    go({});
    setShown({ deck, url: null, opened: ++opened.current });
  }).catch((e: Error) => fail(e instanceof DeckError ? new DeckError(e.problems.map((p) => `${file.name}: ${p}`)) : e));
  const choose = () => field.current!.click();

  const leave = (at?: string) => { setShown(undefined); go(at && at !== own ? { at } : {}); };
  const way = useMemo((): Crumb[] => [{ label: "Library", go: () => leave() }, ...(holder && holder.id !== own ? [{ label: holder.title, go: () => leave(holder.id) }] : [])], [holder, own]);
  const file = <input ref={field} type="file" hidden accept=".md,.markdown,.yaml,.yml" aria-label="Deck file" onChange={(e) => {
    const picked = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (picked) void open(picked);
  }} />;

  const groups = useMemo(() => !here ? [] : (Object.keys(KINDS) as Kind[]).map((k): Group => {
    const { title, icon: glyph, colour } = KINDS[k];
    return { title, items: (kinds.get(here.id)?.[k]?.slides ?? []).map((s, i) => ({ id: `${k}#${i + 1}`, title: s.title, ...(s.link && { meta: s.link.title }), art: whole(s, `${k}${here.id}${i}`),
      mark: `<svg viewBox="0 0 24 24">${drawn(icon({ icon: glyph }))}</svg>`, color: ink({ colour })! })) };
  }), [here, here && kinds.get(here.id)]);

  if (problems) return <><Problems problems={problems}><button type="button" onClick={() => { setProblems(undefined); leave(); }}>Back to the library</button></Problems>{file}</>;
  if (shown) return (
    <div className="mm-alone">
      <Player key={shown.opened} deck={shown.deck} hash={!!shown.url} focus view="overview" way={way} onMove={() => tell_place()}
        tools={<button type="button" title="Open a file of your own (.md or .deck.yaml)" aria-label="Open a file" onClick={choose}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d={OPEN} /></svg></button>} />
      {file}
    </div>
  );
  if (spot.deck || !sites || !here || spot.media && !media.has(here.id)) return file;
  const open_one = (id: string) => { const [k, n] = id.split("#"); go(is_kind(k!) ? { media: k, ...(here.id !== own && { at: here.id }) } : { deck: id }, is_kind(k!) ? Number(n) : undefined); };
  return (
    <div className="mm-alone">
      <Library trail={here.id === sites[0]!.id ? [{ label: "Library" }] : [{ label: "Library", go: () => go({}) }, { label: here.title }]} unit={UNIT} title="Presentations" groups={groups} shelves={shelves!} {...(own && { own })} at={here.id} onShelf={(id) => go(id === sites[0]!.id ? {} : { at: id })}
        items={here.decks.map((d) => { const got = arts.get(d.url); return { id: d.url, title: d.title, ...(d.text && { text: d.text }), ...(got && { art: got.art, meta: got.slides ? `${got.slides} slides` : "This one could not be read" }) }; })}
        onOpen={open_one}>
        <p className="mnd-library-more">Have a presentation of your own? <button type="button" onClick={choose}>Open a file</button>. It stays in your browser.</p>
      </Library>
      {file}
    </div>
  );
}


follow_host();
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
