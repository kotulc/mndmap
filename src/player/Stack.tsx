/** A deck closed: a card with the rest of the deck piled behind it, so it reads as something to open.
 *  Pressed, it plays over the whole window, and Close or Esc gives the page back with the focus on it. */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Deck } from "../deck";
import { picture } from "../cover";
import { escape } from "../markdown";
import { Player } from "./Player";


export type StackProps = {
  deck: Deck;
  /** What it holds, for its foot: "slides" unless said ("pages", "cards"). */
  unit?: string;
  /** How many, when not its slides. */
  count?: number;
  /** A line under its title; else its first slide's. */
  text?: string;
  /** A picture for its face (an address); else the deck's `cover`, else its first drawing. */
  cover?: string;
  /** The slide it opens at, from 1. */
  start?: number;
  /** Whether it is open at once. */
  open?: boolean;
};


type WindowProps = { deck: Deck; start?: number; onClose: () => void };


/** A deck played over the whole window. */
function Window({ deck, start = 1, onClose }: WindowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal(); }, []);
  return (
    <dialog ref={dialog} className="mm-embed" aria-label={deck.title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <Player deck={deck} start={start} focus onLeave={onClose} />
    </dialog>
  );
}


export function Stack({ deck, unit = "slides", count = deck.slides.length, text, cover, start, open: opened = false }: StackProps) {
  const [open, setOpen] = useState(opened);
  const face = useRef<HTMLButtonElement>(null);
  const line = text ?? deck.slides[0]!.text;
  const close = () => { setOpen(false); requestAnimationFrame(() => face.current?.focus({ preventScroll: true })); };

  // The face is its cover's picture; a deck of words alone has its title there
  const name = `mm${useId().replace(/[^\w-]/g, "")}`;
  const art = useMemo(() => picture(deck, name) || `<h2>${escape(deck.title)}</h2>`, [deck, name]);

  return (
    <div className="mm-pile" style={{ "--mm-behind": Math.min(2, count - 1) } as React.CSSProperties}>
      <button type="button" ref={face} className="mm-pile-face" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {cover ? <span className="mm-pile-art"><img src={cover} alt="" loading="lazy" /></span>
          : <span className="mm-pile-art" dangerouslySetInnerHTML={{ __html: art }} />}
        <span className="mm-pile-told">
          <b>{deck.title}</b>
          {line && <span>{line}</span>}
          <small>{count} {count === 1 ? unit.replace(/s$/, "") : unit}<i>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4" /></svg>Open</i></small>
        </span>
      </button>
      {open && <Window deck={deck} start={start} onClose={close} />}
    </div>
  );
}
