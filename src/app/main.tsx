/** The static deck app: plays the deck at `?deck=<url>`, else the bundled sample. A deck that does
 *  not read is shown as its list of problems. */
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { read, type Deck } from "../deck";
import { Player } from "../player/Player";
import sample from "../../samples/mndsite.deck.yaml?raw";


function App() {
  const [deck, setDeck] = useState<Deck | string>();

  useEffect(() => {
    const url = new URLSearchParams(location.search).get("deck");
    // A host that answers a missing file with its own page has no deck there either
    const found = (r: Response) => r.ok && !r.headers.get("content-type")?.includes("html");
    const text = url ? fetch(url).then((r) => (found(r) ? r.text() : Promise.reject(new Error(`${url}: not found`))))
      : Promise.resolve(sample);
    text.then((t) => {
      const opened = read(t);
      document.title = opened.title;
      setDeck(opened);
    }).catch((e: Error) => setDeck(e.message));
  }, []);

  if (typeof deck === "string") return <pre className="mm-problems">{deck}</pre>;
  return deck ? <Player deck={deck} /> : null;
}


createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
