/** The static deck app: plays the deck at `?deck=<url>` (a YAML deck, or a Markdown page by its
 *  `.md`), else the bundled sample page, in the whole window with the keys its own: the overview
 *  first, or the slide the hash names. Its bar renames the deck, opens another from a file and saves
 *  the one shown as text. A deck that does not read shows its problems. */
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { DeckError, type Deck } from "../deck";
import { Player } from "../player/Player";
import { Problems } from "../player/Problems";
import { deck_of, rename, source, type Source } from "../source";
import { follow_host } from "./host";
import { Open, Save } from "./Tools";
import sample from "../../samples/mndsite.md?raw";
import "../theme.css";
import "../style.css";


/** The deck shown: `opened` counts the files opened, each starting the player afresh. */
type Shown = { from: Source; deck: Deck; opened: number };


function App() {
  const [shown, setShown] = useState<Shown>();
  const [problems, setProblems] = useState<string[]>();
  const fail = (e: Error) => setProblems(e instanceof DeckError ? e.problems : [e.message]);

  useEffect(() => {
    const url = new URLSearchParams(location.search).get("deck");
    if (!url) return setShown(start(source(sample, "mndsite.md")));
    // A host that answers a missing file with its own page has no deck there either
    const found = (r: Response) => r.ok && !r.headers.get("content-type")?.includes("html");
    const name = new URL(url, location.href).pathname.split("/").at(-1)!;
    fetch(url).then((r) => (found(r) ? r.text() : Promise.reject(new DeckError([`${url}: not found`]))))
      .then((text) => setShown(start(source(text, name)))).catch(fail);
  }, []);

  useEffect(() => { if (shown) document.title = shown.deck.title; }, [shown]);

  // A file opened takes the place of the deck the address names
  const open = (file: File) => file.text().then((text) => {
    const next = start(source(text, file.name), (shown?.opened ?? 0) + 1);
    history.replaceState(null, "", location.pathname);
    setProblems(undefined);
    setShown(next);
  }).catch((e: Error) => fail(e instanceof DeckError ? new DeckError(e.problems.map((p) => `${file.name}: ${p}`)) : e));
  const retitle = (title: string) => setShown((s) => s && start(rename(s.from, title), s.opened));
  const tools = useMemo(() => shown && <><Open onOpen={open} /><Save source={shown.from} /></>, [shown]);

  if (problems) return (
    <Problems problems={problems}>
      <Open onOpen={open} />
      {shown && <button type="button" onClick={() => setProblems(undefined)}>Back to {shown.deck.title}</button>}
    </Problems>
  );
  return shown ? <Player key={shown.opened} deck={shown.deck} hash focus view="overview" tools={tools} onTitle={retitle} /> : null;
}


/** A source read, to be shown; throws a DeckError listing every problem found. */
function start(from: Source, opened = 0): Shown {
  return { from, deck: deck_of(from), opened };
}


follow_host();
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
