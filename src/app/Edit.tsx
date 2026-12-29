/** The editing panel beside the player: the open slide's visual, the order of its cards, its text, and
 *  notes for whoever works on it next. Every change is a change to the page's text (`text.ts`), so what
 *  is saved is still the Markdown its author wrote. */
import { useEffect, useState, type DragEvent } from "react";
import { suited } from "../cards/suit";
import type { Slide } from "../deck";
import { arranged, cards_of, moved, noted, notes_of, reordered, said, say, sections } from "./text";

export type EditProps = {
  text: string;
  /** The open slide, and its place among the page's sections (none for the opening). */
  slide: Slide;
  section: number;
  /** Where it is in the deck, as the player counts it: "3 of 7". */
  place: string;
  /** How many links the slide's cards have between them. */
  links: number;
  problems?: string[];
  onText: (text: string) => void;
  /** Called when a slide moves, by how far. */
  onSlide: (by: number) => void;
};


export function Edit({ text, slide, section, place, links, problems, onText, onSlide }: EditProps) {
  const own = said(text, section);
  const { filed, names } = cards_of(text, section);
  const [note, setNote] = useState("");
  const [held, setHeld] = useState<number>();
  // What is typed stays as typed, until the slide or its text changes from elsewhere
  const [typed, setTyped] = useState(own);
  useEffect(() => { setTyped((t) => t.trimEnd() === own ? t : own); }, [own]);

  if (section < 0) return (
    <aside className="mm-edit"><p className="mm-edit-hint">This is the opening. Go to a slide to change how it is shown.</p></aside>
  );
  const block = /^```mndmap/m.test(own);
  const now = /^layout:\s*(\S+)/m.exec(own)?.[1] ?? (filed ? "grid" : "");
  const carded = block && (filed || names.length > 0);
  const count = sections(text).length;
  const drop = (to: number) => (e: DragEvent) => {
    e.preventDefault();
    if (held !== undefined && held !== to) onText(moved(text, section, held, to));
    setHeld(undefined);
  };
  const slip = (by: number) => { onText(reordered(text, section, section + by)); onSlide(by); };

  return (
    <aside className="mm-edit" aria-label="Edit this slide">
      <header>
        <h2>Slide {place}</h2>
        <button type="button" disabled={!section} onClick={() => slip(-1)} title="Move this slide earlier">Earlier</button>
        <button type="button" disabled={section === count - 1} onClick={() => slip(1)} title="Move this slide later">Later</button>
      </header>

      {carded && <section>
        <h3>Show as</h3>
        <div className="mm-visuals" role="radiogroup" aria-label="Show as">
          {suited(slide, filed, links, slide.hues === "none").map((c) => (
            <button key={c.layout} type="button" role="radio" aria-checked={now === c.layout} disabled={!!c.not && now !== c.layout}
              title={c.not ?? c.why} onClick={() => onText(arranged(text, section, c.layout))}>
              <Art of={c.layout} /><span>{NAMES[c.layout]}</span>{c.best && <em>fits best</em>}
            </button>
          ))}
        </div>
      </section>}

      {carded && <section>
        <h3>Cards, in order</h3>
        <ol className="mm-order">
          {names.map((name, i) => (
            <li key={`${name}${i}`} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", name); setHeld(i); }}
              onDragEnd={() => setHeld(undefined)} onDragOver={(e) => e.preventDefault()} onDrop={drop(i)} className={held === i ? "mm-held" : ""}>
              <span>{name}</span>
              <button type="button" aria-label={`Move ${name} up`} disabled={!i} onClick={() => onText(moved(text, section, i, i - 1))}>↑</button>
              <button type="button" aria-label={`Move ${name} down`} disabled={i === names.length - 1} onClick={() => onText(moved(text, section, i, i + 1))}>↓</button>
            </li>
          ))}
        </ol>
      </section>}

      <section className="mm-edit-text">
        <h3><label htmlFor="mm-text">Text</label></h3>
        <textarea id="mm-text" spellCheck value={typed} onChange={(e) => { setTyped(e.target.value); onText(say(text, section, e.target.value)); }} />
        {problems && <ul className="mm-edit-problems" role="status">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      </section>

      <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) onText(noted(text, section, note)); setNote(""); }}>
        <h3><label htmlFor="mm-note">Notes for the next edit</label></h3>
        {notes_of(text, section).map((n, i) => <p key={i} className="mm-edit-note">{n}</p>)}
        <div><input id="mm-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Too much text on payments" /><button type="submit">Add</button></div>
      </form>
    </aside>
  );
}

const NAMES: Record<string, string> = {
  grid: "Grid", steps: "Steps", compare: "Compare", layers: "Layers", numbers: "Numbers", links: "Links", profile: "Profile", board: "Board", cards: "Tiles",
};

// Each visual as a small drawing of itself
const ART: Record<string, string> = {
  grid: "M2 3h10v8H2zM14 3h10v8H14zM2 13h10v8H2zM14 13h10v8H14z", steps: "M1 8h6v8H1zM10 8h6v8h-6zM19 8h6v8h-6zM7 12h3M16 12h3",
  compare: "M2 3h6v18H2zM10 3h6v18h-6zM18 3h6v18h-6zM2 9h6M10 9h6M18 9h6", layers: "M2 3h22v5H2zM2 10h22v5H2zM2 17h22v5H2z",
  numbers: "M3 21V12h5v9M10.500 21V7h5v14M18 21V3h5v18", links: "M2 9h7v6H2zM17 3h7v6h-7zM17 15h7v6h-7zM9 12h4V6h4M13 12v6h4",
  profile: "M1 5h6v14H1zM10 3h6v18h-6zM19 5h6v14h-6z", board: "M2 3h6v7H2zM2 13h6v7H2zM10 3h6v7h-6zM18 3h6v7h-6zM18 13h6v7h-6z",
  cards: "M2 3h13v18H2zM17 3h7v7h-7zM17 12h7v9h-7z",
};

function Art({ of }: { of: string }) {
  return <svg viewBox="0 0 26 24" width="26" height="24" aria-hidden><path d={ART[of]} /></svg>;
}
