/** A slide of cards on the stage (docs/format.md, "Cards"): its cards tiled to fill it, one open at a
 *  time. A click on a card opens it; on the ground, or its ×, goes back out. */
import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { table } from "../cards/table";
import type { Tree } from "../cards/tree";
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
};


export function Cards({ slide, of, frame, still, open, onOpen, onOut }: CardsProps) {
  const host = useRef<HTMLDivElement>(null);
  const cards = useRef<ReturnType<typeof table>>();
  const looks = useMemo(() => lights(frame, slide.nodes), [frame, slide]);

  useEffect(() => {
    cards.current = table(host.current!, of, still);
    return () => cards.current?.close();
  }, [of, still]);
  useEffect(() => { cards.current?.light(looks); }, [looks, of, still]);
  useEffect(() => { void cards.current?.show(open); }, [open, of, still]);

  // A link in a tile is only its text: the card opens, and there the link is live
  const click = (e: MouseEvent) => {
    const at = e.target as Element;
    const card = at.closest<HTMLElement>("[data-card]");
    if (card) {
      e.preventDefault();
      onOpen(card.dataset.card!);
    } else if (!at.closest("a")) onOut();
  };
  return <div className={`mm-cards${open ? " mm-cards-in" : ""}`} ref={host} onClick={click} />;
}
