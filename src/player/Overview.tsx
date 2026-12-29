/** The deck's overview, after mndsite's cards view: every slide a tile (drawn whole as a still,
 *  the cover as its picture, else its body or its title when it draws nothing, over its title and line) and the picked one told in a panel:
 *  its line, its body, its steps, and the way to play it. Laid out as a `grid` of tiles over the
 *  panel, or a `stack`, a column of tiles beside the picked slide drawn large and told. The picked
 *  slide's art carries the zoom's name, so full screen grows out of it (`Player`). */
import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { Deck, Slide } from "../deck";
import { covers, picture } from "../cover";
import { drawn, GRID } from "../glyphs";
import { escape, markdown } from "../markdown";
import { whole } from "../still";
import { Legend } from "./Legend";


export type Layout = "grid" | "stack";

export type OverviewProps = {
  deck: Deck;
  layout: Layout;
  /** The picked slide's index. */
  pick: number;
  /** Ids in the stills are prefixed with it, unique on the page; the zoom is named by it. */
  name: string;
  tiles: RefObject<HTMLDivElement>;
  onPick: (slide: number) => void;
  onOpen: (slide: number) => void;
  /** Full screen at the slide, playing on from it. */
  onPlay: (slide: number) => void;
};


export function Overview({ deck, layout, pick, name, tiles, onPick, onOpen, onPlay }: OverviewProps) {
  // Each slide's art, drawn once per deck; the picked one's named for the zoom
  const arts = useMemo(() => deck.slides.map((s, i) => s.nodes.length
    ? whole(s, `${name}-${i}`, deck.drawing) : covers(deck, i) && picture(deck, name) || (s.body ? markdown(s.body) : titled(s))), [deck, name]);
  // Drawn, or the cover's picture; else words
  const pictured = (i: number) => deck.slides[i]!.nodes.length > 0 || covers(deck, i) && !!picture(deck, name);
  const art = (i: number, zoom: boolean) => (
    <div className={pictured(i) ? "mm-art" : "mm-art mm-art-text"}
      style={zoom ? { viewTransitionName: `${name}-zoom` } : undefined} dangerouslySetInnerHTML={{ __html: arts[i]! }} />
  );
  // In a stack, the picked slide large: its drawing, which opens it, or its body as the stage shows it
  const large = layout === "stack";
  const stage = !large ? undefined
    : pictured(pick) ? <button className="mm-panel-art" key={pick} onClick={() => onOpen(pick)} title="Full screen (Enter)">{art(pick, true)}</button>
    : <div className="mm-panel-art" key={pick}><div className="mm-slide-body" style={{ viewTransitionName: `${name}-zoom` }}
      dangerouslySetInnerHTML={{ __html: arts[pick]! }} /></div>;

  // The picked tile kept in view, scrolling only the tiles (not the page or the player); at once
  // on opening, so a zoom lands on it
  const opened = useRef(false);
  useEffect(() => {
    const box = tiles.current;
    const tile = box?.children[pick] as HTMLElement | undefined;
    if (!box || !tile) return;
    const behavior = opened.current ? "smooth" : "instant";
    opened.current = true;
    const top = tile.offsetTop - 20;
    const bottom = tile.offsetTop + tile.offsetHeight + 20 - box.clientHeight;
    if (top < box.scrollTop) box.scrollTo({ top, behavior });
    // A tile taller than the box shows from its top
    else if (bottom > box.scrollTop) box.scrollTo({ top: Math.min(top, bottom), behavior });
  }, [tiles, pick, layout]);

  return (
    <div className={`mm-overview mm-${layout}`}>
      <div className="mm-tiles" ref={tiles} role="listbox" aria-label="Slides">
        {deck.slides.map((s, i) => (
          <button key={i} className={`mm-tile${i === pick ? " mm-picked" : ""}`} role="option" aria-selected={i === pick}
            tabIndex={-1} onClick={() => onPick(i)} onDoubleClick={() => onOpen(i)}>
            {art(i, i === pick && !large)}
            <div className="mm-tile-name"><span>{i + 1}</span>{s.title}</div>
            {s.text && <div className="mm-tile-line">{s.text}</div>}
          </button>
        ))}
      </div>
      <Panel deck={deck} pick={pick} onPick={onPick} onPlay={onPlay} art={stage} told={large && !pictured(pick)} />
    </div>
  );
}


/** A slide with nothing but its title and line, as its art. */
function titled({ title, text }: Slide): string {
  return `<h2>${escape(title)}</h2>${text ? `<p>${escape(text)}</p>` : ""}`;
}


type PanelProps = Pick<OverviewProps, "deck" | "pick" | "onPick" | "onPlay"> & { art?: JSX.Element; told: boolean };

/** The picked slide told: its art drawn large (in a stack), its line, its body (unless that is `told`
 *  by its art) and its steps; then the slides beside it. */
function Panel({ deck, pick, onPick, onPlay, art, told }: PanelProps) {
  const slide = deck.slides[pick]!;
  const steps = slide.builds.map((b) => b.text).filter(Boolean);
  const body = useMemo(() => !told && slide.body && markdown(slide.body), [slide, told]);
  return (
    <aside className="mm-panel" aria-live="polite">
      {art}
      <div className="mm-told mnd-side" key={`told${pick}`}>
        <header className="mnd-side-head">
          <svg viewBox={`0 0 ${GRID} ${GRID}`} className="mm-panel-icon" aria-hidden dangerouslySetInnerHTML={{ __html: drawn("about_slides") }} />
          <div><h2>{slide.title}</h2><div className="mm-crumbs">{deck.title} · slide {pick + 1} of {deck.slides.length}</div></div>
        </header>
        {slide.text && <p className="mm-lead">{slide.text}</p>}
        {body && <div className="mm-panel-body" dangerouslySetInnerHTML={{ __html: body }} />}
        {steps.length > 0 && <details className="mnd-block" open><summary>Steps<span className="mnd-count">{steps.length}</span></summary><ol className="mm-panel-steps">{steps.map((t, i) => <li key={i}>{t}</li>)}</ol></details>}
        {deck.legend.length > 0 && <details className="mnd-block" open><summary>Key</summary><div><Legend rows={deck.legend} /></div></details>}
        <div className="mm-panel-nav">
          <button disabled={pick === 0} onClick={() => onPick(pick - 1)} aria-label="Previous slide">←</button>
          <button className="mm-play" onClick={() => onPlay(pick)}>Play from here ▸</button>
          <button disabled={pick === deck.slides.length - 1} onClick={() => onPick(pick + 1)} aria-label="Next slide">→</button>
        </div>
      </div>
    </aside>
  );
}
