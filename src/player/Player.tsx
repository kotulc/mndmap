/** A deck played: the stage, the slide's title and words under it, and where the reader is. Keys
 *  step through it; P plays it at its pace. The slide's number is the address's hash (`#3`).
 *
 *  | Key | Does |
 *  |---|---|
 *  | → Space PageDown | the next build, else the next slide |
 *  | ← PageUp Backspace | back the same way |
 *  | Home End | the first slide, the last |
 *  | P | play from here at the deck's pace, or pause | */
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useMemo, useState } from "react";
import type { Deck } from "../deck";
import { frame, step, type Place } from "../frame";
import { Stage } from "./Stage";
import "@xyflow/react/dist/style.css";
import "./player.css";


export function Player({ deck }: { deck: Deck }) {
  const [at, setAt] = useState<Place>(() => ({ slide: opening(deck), step: 0 }));
  const [playing, setPlaying] = useState(false);
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const slide = deck.slides[at.slide]!;
  const now = frame(slide, at.step);

  // Keys move through the deck
  useEffect(() => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => setAt((a) => step(deck, a, 1)), " ": () => setAt((a) => step(deck, a, 1)),
      PageDown: () => setAt((a) => step(deck, a, 1)), ArrowLeft: () => setAt((a) => step(deck, a, -1)),
      PageUp: () => setAt((a) => step(deck, a, -1)), Backspace: () => setAt((a) => step(deck, a, -1)),
      Home: () => setAt({ slide: 0, step: 0 }), End: () => setAt({ slide: deck.slides.length - 1, step: 0 }),
      p: () => setPlaying((p) => !p),
    };
    const press = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !keys[e.key]) return;
      e.preventDefault();
      keys[e.key]!();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [deck]);

  // Playing steps on at the deck's pace, and stops at the end
  useEffect(() => {
    if (!playing || !deck.pace) return;
    const timer = setInterval(() => setAt((a) => {
      const next = step(deck, a, 1);
      if (next === a) setPlaying(false);
      return next;
    }), deck.pace * 1000);
    return () => clearInterval(timer);
  }, [playing, deck]);

  // The address names the slide
  useEffect(() => { history.replaceState(null, "", `#${at.slide + 1}`); }, [at.slide]);

  return (
    <div className="mm-player">
      <header className="mm-bar">
        <span className="mm-deck-title">{deck.title}</span>
        <span className="mm-place">{at.slide + 1} / {deck.slides.length}</span>
      </header>
      <main className="mm-stage">
        <ReactFlowProvider>
          <Stage slide={slide} frame={now} still={still} />
        </ReactFlowProvider>
      </main>
      <footer className="mm-caption">
        <h1 className="mm-title">{slide.title}</h1>
        <p className="mm-text" key={`${at.slide}.${at.step}`}>{now.text}</p>
        <div className="mm-steps" aria-hidden>
          {Array.from({ length: slide.builds.length + 1 }, (_, i) => <i key={i} className={i <= at.step ? "mm-done" : ""} />)}
        </div>
      </footer>
    </div>
  );
}


/** The slide the address names (`#3`), else the first. */
function opening(deck: Deck): number {
  const n = Number(location.hash.slice(1)) - 1;
  return Number.isInteger(n) && n >= 0 && n < deck.slides.length ? n : 0;
}
