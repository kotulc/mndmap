/** The static deck app: plays the deck at `?deck=<url>` (a YAML deck, or a Markdown page by its
 *  `.md`), else the bundled sample page, in the whole window with the keys its own: the overview
 *  first, or the slide the hash names. A deck that does not read shows its problems. */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DeckError, read, type Deck } from "../deck";
import { readPage } from "../page";
import { Player } from "../player/Player";
import { Problems } from "../player/Problems";
import sample from "../../samples/mndsite.md?raw";
import "../theme.css";
import "../style.css";


function App() {
  const [deck, setDeck] = useState<Deck | string[]>();

  useEffect(() => {
    const url = new URLSearchParams(location.search).get("deck");
    // A host that answers a missing file with its own page has no deck there either
    const found = (r: Response) => r.ok && !r.headers.get("content-type")?.includes("html");
    const text = url ? fetch(url).then((r) => (found(r) ? r.text() : Promise.reject(new DeckError([`${url}: not found`]))))
      : Promise.resolve(sample);
    text.then((t) => {
      const opened = !url || new URL(url, location.href).pathname.endsWith(".md") ? readPage(t) : read(t);
      document.title = opened.title;
      setDeck(opened);
    }).catch((e: Error) => setDeck(e instanceof DeckError ? e.problems : [e.message]));
  }, []);

  if (Array.isArray(deck)) return <Problems problems={deck} />;
  return deck ? <Player deck={deck} hash focus view="overview" /> : null;
}


createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
