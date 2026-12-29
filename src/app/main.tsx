/** The static deck app: plays the deck at `?deck=<url>` (a YAML deck, or a Markdown page by its
 *  `.md`), else the bundled sample page, in the whole window with the keys its own: the overview
 *  first, or the slide the hash names. Its bar renames the deck, opens another from a file and saves
 *  the one shown as text. Edit opens a panel that changes the open slide of a page (`Edit.tsx`). A deck that does not read shows its problems. */
import { StrictMode, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { DeckError, type Deck } from "../deck";
import { Player } from "../player/Player";
import { Problems } from "../player/Problems";
import { deck_of, rename, source, type Source } from "../source";
import { placed } from "../cover";
import { gather, id_of, type Found } from "../cards/files";
import { opens, split } from "../page";
import { Edit } from "./Edit";
import { follow_host, useHostBar } from "./host";
import { HostBar, type Tool } from "./HostBar";
import { ICONS, Open, Save, save } from "./Tools";
import sample from "../../samples/mndmap/deck.md?raw";
import picture from "../../samples/mndmap/player.png";
import "../theme.css";
import "../style.css";
import "./edit.css";


/** The deck shown: `opened` counts the files opened, each starting the player afresh. */
type Shown = { from: Source; deck: Deck; opened: number; found: Found; base: string };


function App() {
  const [shown, setShown] = useState<Shown>();
  const [problems, setProblems] = useState<string[]>();
  // The panel open, the slide it is about, and what keeps the text last typed from being shown
  const [editing, setEditing] = useState(() => new URLSearchParams(location.search).has("edit"));
  const [at, setAt] = useState(() => Math.max(0, (Number(location.hash.slice(1)) || 1) - 1));
  // Where a slide moved in the page takes the player, until it is there
  const [jump, setJump] = useState<number>();
  const [amiss, setAmiss] = useState<string[]>();
  // The page holding the app may draw the bar; the file field stays here
  const hosted = useHostBar();
  const file = useRef<HTMLDivElement>(null);
  const fail = (e: Error) => setProblems(e instanceof DeckError ? e.problems : [e.message]);

  useEffect(() => {
    const url = new URLSearchParams(location.search).get("deck");
    if (!url) return void start(source(sample, "mndmap.md"), new URL(picture, location.href).href).then(setShown);
    // A host that answers a missing file with its own page has no deck there either
    const found = (r: Response) => r.ok && !r.headers.get("content-type")?.includes("html");
    const name = new URL(url, location.href).pathname.split("/").at(-1)!;
    fetch(url).then((r) => (found(r) ? r.text() : Promise.reject(new DeckError([`${url}: not found`]))))
      .then((text) => start(source(text, name), new URL(url, location.href).href)).then(setShown).catch(fail);
  }, []);

  useEffect(() => { if (shown) document.title = shown.deck.title; }, [shown]);

  // A file opened takes the place of the deck the address names
  const open = (file: File) => file.text().then(async (text) => {
    const next = await start(source(text, file.name), location.href, (shown?.opened ?? 0) + 1);
    history.replaceState(null, "", location.pathname);
    setProblems(undefined);
    setShown(next);
  }).catch((e: Error) => fail(e instanceof DeckError ? new DeckError(e.problems.map((p) => `${file.name}: ${p}`)) : e));
  const retitle = (title: string) => setShown((s) => { if (!s) return s; const from = rename(s.from, title); return { ...s, from, deck: placed(deck_of(from, s.found), s.base) }; });

  // The page as edited: shown once it reads, its last good deck until then; the text is kept either way
  const turn = useRef(0);
  const edited = async (text: string) => {
    const s = shown!;
    const from = { ...s.from, text };
    const mine = ++turn.current;
    setShown({ ...s, from });
    const found = await gather(text, s.base, s.found);
    if (mine !== turn.current) return;
    try {
      setShown({ ...s, from, found, deck: placed(deck_of(from, found), s.base) });
      setAmiss(undefined);
    } catch (e) {
      setAmiss(e instanceof DeckError ? e.problems : [(e as Error).message]);
    }
  };
  const tools = useMemo(() => shown && <>
    {shown.from.page && <button type="button" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>{editing ? "Done" : "Edit"}</button>}
    <Open onOpen={open} /><Save source={shown.from} /></>, [shown, editing]);

  if (problems) return (
    <Problems problems={problems}>
      <Open onOpen={open} />
      {shown && <button type="button" onClick={() => setProblems(undefined)}>Back to {shown.deck.title}</button>}
    </Problems>
  );
  if (!shown) return null;
  const page = shown.from.page;
  const slide = Math.min(at, shown.deck.slides.length - 1);
  const own: Tool[] = [
    ...(page ? [{ id: "edit", label: editing ? "Stop editing" : "Edit this deck", icon: ICONS.edit, pressed: editing, run: () => setEditing((e) => !e) }] : []),
    { id: "open", label: "Open a deck (.md or .deck.yaml)", icon: ICONS.open, run: () => file.current!.querySelector("input")!.click() },
    { id: "save", label: `Save this deck as ${shown.from.name}`, icon: ICONS.save, run: () => save(shown.from) },
  ];
  const player = <Player key={shown.opened} deck={shown.deck} hash focus={!editing} view={editing ? "full" : "overview"} slide={jump}
    tools={tools} bar={hosted ? (b) => <HostBar {...b} own={own} /> : true} onTitle={retitle} onMove={(to) => { setAt(to.slide); setJump(undefined); }} />;
  return (
    <div className={editing && page ? "mm-desk" : "mm-alone"}>
      {player}
      {hosted && <div ref={file} hidden><Open onOpen={open} /></div>}
      {editing && page && <Edit text={shown.from.text} slide={shown.deck.slides[slide]!} section={slide - (opens(split(shown.from.text)) ? 1 : 0)}
        place={`${slide + 1} of ${shown.deck.slides.length}`} links={links(shown)} problems={amiss} onText={edited} onSlide={(by) => setJump(at + by)} />}
    </div>
  );

  function links({ found }: Shown): number {
    const ids = new Set(shown!.deck.slides[slide]!.nodes.map((n) => n.id));
    return [...found.values()].reduce((n, c) => n + (c && typeof c !== "string" && ids.has(String(c.node.id)) ? new Set(c.links.map((l) => id_of(l.to)).filter((to) => ids.has(to))).size : 0), 0);
  }
}


/** A source read, and the cards its slides name, to be shown; throws a DeckError listing every problem
 *  found. */
async function start(from: Source, base: string, opened = 0): Promise<Shown> {
  const found: Found = from.page ? await gather(from.text, base) : new Map();
  return { from, deck: placed(deck_of(from, found), base), opened, found, base };
}


follow_host();
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
