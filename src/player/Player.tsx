/** A deck played: the stage, the slide's title and words under it, and where the reader is. It fills
 *  its container and renders on a server (nothing reads the window until it mounts). Keys step
 *  through it while it has the focus (a click gives it); P plays it at its pace. With `hash`, the
 *  address's hash names the slide (`#3`), read on mount and kept as the reader moves.
 *
 *  | Key | Does |
 *  |---|---|
 *  | → Space PageDown | the next build, else the next slide |
 *  | ← PageUp Backspace | back the same way |
 *  | Home End | the first slide, the last |
 *  | P | play from here at the deck's pace, or pause | */
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useState, type KeyboardEvent } from "react";
import type { Deck } from "../deck";
import { frame, step, type Place } from "../frame";
import { Stage } from "./Stage";


export type PlayerProps = {
  deck: Deck;
  /** The slide it opens at, from 1; else the hash's (with `hash`), else the first. */
  start?: number;
  /** Keep the slide in the address's hash, as the standalone app does. */
  hash?: boolean;
  /** Take the keyboard's focus on mount, as the standalone app does. */
  focus?: boolean;
};


export function Player({ deck, start, hash = false, focus = false }: PlayerProps) {
  // The opening slide: `start`, else the hash's (read only in a browser), else the first
  const [at, setAt] = useState<Place>(() => {
    const named = hash && start === undefined && typeof location !== "undefined" ? Number(location.hash.slice(1)) : start;
    return { slide: clamp(deck, (named ?? 1) - 1), step: 0 };
  });
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState(false);
  const slide = deck.slides[at.slide]!;
  const now = frame(slide, at.step);

  // On mount: the reader's motion setting
  useEffect(() => { setStill(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  // The address names the slide
  useEffect(() => {
    if (hash) history.replaceState(null, "", `#${at.slide + 1}`);
  }, [hash, at.slide]);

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

  // Keys move through the deck while it has the focus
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

  return (
    <div className="mm-player" tabIndex={0} onKeyDown={press} ref={(el) => { if (focus) el?.focus(); }}
      aria-roledescription="presentation" aria-label={deck.title}>
      <div className="mm-bar">
        <span className="mm-deck-title">{deck.title}</span>
        <span className="mm-place">{at.slide + 1} / {deck.slides.length}</span>
      </div>
      <div className="mm-stage">
        <ReactFlowProvider>
          <Stage slide={slide} drawing={deck.drawing} frame={now} still={still} />
        </ReactFlowProvider>
      </div>
      <div className="mm-caption">
        <h2 className="mm-title">{slide.title}</h2>
        <p className="mm-text" key={`${at.slide}.${at.step}`} aria-live="polite">{now.text}</p>
        <div className="mm-steps" aria-hidden>
          {Array.from({ length: slide.builds.length + 1 }, (_, i) => <i key={i} className={i <= at.step ? "mm-done" : ""} />)}
        </div>
      </div>
    </div>
  );
}


/** A slide's index kept within the deck; the first for anything else. */
function clamp(deck: Deck, n: number): number {
  return Number.isInteger(n) && n >= 0 && n < deck.slides.length ? n : 0;
}
