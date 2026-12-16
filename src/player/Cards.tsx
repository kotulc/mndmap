/** A slide of cards on the stage (docs/format.md, "Cards"): its cards tiled to fill it, one open at a
 *  time. A click on a card opens it; on the ground, or its ×, goes back out. The card picked (by the
 *  keys, or pointed at in the site look) is told: in a panel beside the cards (`panel`), else by the
 *  host (`onPick`). */
import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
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
  /** Tell the card picked in a panel beside the cards (the site look, where there is room). */
  panel?: boolean;
};

// The most a card's brief says, in characters, cut at a word
const BRIEF = 160;


export function Cards({ slide, of, frame, still, open, onOpen, onOut, onPick, panel = false }: CardsProps) {
  const host = useRef<HTMLDivElement>(null);
  const cards = useRef<ReturnType<typeof table>>();
  const looks = useMemo(() => lights(frame, slide.nodes), [frame, slide]);
  const site = slide.look === "site";
  const [pick, setPick] = useState<string>();

  useEffect(() => {
    cards.current = table(host.current!, of, still, slide.look);
    return () => cards.current?.close();
  }, [of, still, slide.look]);
  useEffect(() => { cards.current?.light(looks); }, [looks, of, still]);
  useEffect(() => { void cards.current?.show(open); }, [open, of, still]);

  // A pick lasts until the card open changes
  const choose = (id?: string) => { setPick(id); onPick?.(id); };
  useEffect(() => choose(), [open, of]);

  // A link in a tile is only its text: the card opens, and there the link is live
  const click = (e: MouseEvent) => {
    const at = e.target as Element;
    const card = at.closest<HTMLElement>("[data-card]");
    if (card) {
      e.preventDefault();
      onOpen(card.dataset.card!);
    } else if (!at.closest("a")) onOut();
  };
  // The card with the focus is picked; in the site look, also the one a mouse points at
  const at = (e: { target: EventTarget }) => (e.target as Element).closest<HTMLElement>("[data-card]")?.dataset.card;
  const point = (e: PointerEvent) => { if (site && e.pointerType === "mouse" && at(e) !== pick) choose(at(e)); };
  const stage = <div className={`mm-cards${open ? " mm-cards-in" : ""}`} ref={host} onClick={click}
    onFocus={(e) => choose(at(e))} onPointerOver={point} />;
  if (!panel) return stage;
  return (
    <div className="mm-site">
      {stage}
      <Told of={of} id={pick ?? open} onOpen={onOpen} />
    </div>
  );
}


/** A card told beside the cards: its name and how much it holds, its words, and the cards it holds,
 *  each with a line of what it says, opened by a click. */
function Told({ of, id, onOpen }: { of: Tree; id: string; onOpen: (id: string) => void }) {
  const entry = of.entries.get(id)!;
  const kids = entry.kids.map((k) => of.entries.get(k)!);
  return (
    <aside className="mm-told-card mm-words" key={id} style={entry.colour ? { ["--mm-id" as string]: entry.colour } : undefined}>
      {entry.title && <h3>{entry.title}{entry.tally && <span className="mm-tally">{entry.tally}</span>}</h3>}
      {entry.said && <div dangerouslySetInnerHTML={{ __html: entry.said }} />}
      {kids.length > 0 && <ul className="mm-told-kids">
        {kids.map((k) => <li key={k.id} style={k.colour ? { ["--mm-id" as string]: k.colour } : undefined}>
          <button type="button" onClick={() => onOpen(k.id)}><b>{k.title}</b>{words(k) && <span>{brief(k)}</span>}</button>
        </li>)}
      </ul>}
    </aside>
  );
}


/** A card's words, cut at a word to a brief. */
export function brief(entry: Parameters<typeof words>[0]): string {
  const all = words(entry);
  return all.length <= BRIEF ? all : `${all.slice(0, BRIEF).replace(/\s+\S*$/, "")}…`;
}
