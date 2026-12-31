/** A slide of cards on the stage (docs/configure/format.md, "Cards"): its cards tiled to fill it, one open at a
 *  time. A click on a card opens it; on the ground, or its ×, goes back out. The card picked by the
 *  keys is told by the host (`onPick`). */
import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { glide, stood, type Stood } from "../cards/glide";
import { table } from "../cards/table";
import { words, type Tree } from "../cards/tree";
import type { Slide } from "../deck";
import type { Frame } from "../frame";
import { lights } from "../lights";


export type CardsProps = {
  slide: Slide;
  of: Tree;
  frame: Frame;
  still: boolean;
  /** The card open (the root: none). */
  open: string;
  onOpen: (id: string) => void;
  onOut: () => void;
  /** Called with the card picked, and with none when the pick goes. */
  onPick?: (id?: string) => void;
};

// The most a card's brief says, in characters, cut at a word
const BRIEF = 160;


export function Cards({ slide, of, frame, still, open, onOpen, onOut, onPick }: CardsProps) {
  const host = useRef<HTMLDivElement>(null);
  const cards = useRef<ReturnType<typeof table>>();
  const looks = useMemo(() => lights(frame, slide.nodes), [frame, slide]);

  // Where the cards stood before the slide was arranged anew under the reader
  const last = useRef<Stood>();
  useEffect(() => {
    const el = host.current!;
    cards.current = table(host.current!, of, still);
    return () => {
      last.current = stood(host.current ?? el);
      cards.current?.close();
    };
  }, [of, still]);
  useEffect(() => { cards.current?.light(looks); }, [looks, of, still]);
  useEffect(() => {
    void cards.current?.show(open);
    if (last.current && !still && !open) glide(host.current!, last.current);
    last.current = undefined;
  }, [open, of, still]);

  // A pick lasts until the card open changes
  useEffect(() => onPick?.(), [open, of]);

  // A link in a tile is only its text: the card opens, and there the link is live
  const click = (e: MouseEvent) => {
    const at = e.target as Element;
    const card = at.closest<HTMLElement>("[data-card]");
    if (card) {
      e.preventDefault();
      onOpen(card.dataset.card!);
    } else if (!at.closest("a")) onOut();
  };
  // The card with the focus is picked
  const focus = (e: { target: EventTarget }) => onPick?.((e.target as Element).closest<HTMLElement>("[data-card]")?.dataset.card);
  return <div className={`mm-cards${open ? " mm-cards-in" : ""}`} ref={host} onClick={click} onFocus={focus} />;
}


/** A card's words, cut at a word to a brief. */
export function brief(entry: Parameters<typeof words>[0]): string {
  const all = words(entry);
  return all.length <= BRIEF ? all : `${all.slice(0, BRIEF).replace(/\s+\S*$/, "")}…`;
}
