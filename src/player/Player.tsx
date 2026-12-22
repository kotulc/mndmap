/** A deck played, in two views: full screen (the stage, the slide's title and line under it, and
 *  where the reader is) and the overview (every slide a tile, the picked one told: a `grid` over
 *  its panel, or a `stack` beside it, by the player's shape until the reader picks one in the bar);
 *  the slide picked in one is the slide open in the other, and full screen zooms out of it. It fills its container and renders on a
 *  server (nothing reads the window until it mounts). Keys work while it has the focus (a click
 *  gives it). With `hash`, the address's hash names the open slide (`#3`), none the overview.
 *
 *  | Key | Full screen | Overview |
 *  |---|---|---|
 *  | → Space PageDown | the next build, else the next slide | → the next slide, ↓ the one below |
 *  | ← PageUp | back the same way | ← the one before, ↑ the one above |
 *  | Home End | the first slide, the last | the same |
 *  | P | play from here at the deck's pace, or pause | |
 *  | ↓ ↑ | the next card on the stage, the one before | by a row |
 *  | Enter | on a card: closer (opened, on a slide of cards), or back | full screen at the picked slide |
 *  | Esc Backspace | out one level: back from a card, else the overview, at this slide | | */
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { line, opened, ROOT, tree } from "../cards/tree";
import type { Deck } from "../deck";
import { frame, step, type Place } from "../frame";
import { markdown } from "../markdown";
import { Bar, type Crumb, type Seen } from "./Bar";
import { Caption } from "./Caption";
import { brief, Cards } from "./Cards";
import { Overview, type Layout } from "./Overview";
import { Stage } from "./Stage";


export type PlayerProps = {
  deck: Deck;
  /** The slide it opens at, from 1; else the hash's (with `hash`), else the first. */
  start?: number;
  /** Keep the slide in the address's hash, as the standalone app does. */
  hash?: boolean;
  /** Take the keyboard's focus on mount, as the standalone app does. */
  focus?: boolean;
  /** The view it opens in: full screen (the default), the overview laid out by the player's
   *  shape, or as a grid or a stack; a slide in the hash opens full screen. */
  view?: View;
  /** Held by the host: the slide and build shown (from 0) and whether it plays; each moves the
   *  player when it changes, and the player still moves itself, reporting through `onMove`. */
  slide?: number;
  step?: number;
  playing?: boolean;
  /** Show the bar (title, trail, place, views); a host with its own controls hides it. */
  bar?: boolean;
  /** A host's own buttons, at the bar's top right; the rest of the bar then takes a second line. */
  tools?: ReactNode;
  /** Called with the title the reader gives the deck in the bar; without it the title is only shown. */
  onTitle?: (title: string) => void;
  /** Called on every move: the slide and build shown (from 0), full screen or not, playing or not. */
  onMove?: (at: Place & { full: boolean; playing: boolean }) => void;
};

export type View = "full" | "overview" | Layout;

// A player narrower than this, or upright, lays the overview out as a grid; a wide one as a stack
const NARROW = 980;
// A player narrower than this has no room for a stack's column of tiles: always a grid
const TIGHT = 600;
// A sideways swipe at least this long, in pixels, steps through the slides
const SWIPE = 48;
// What the keys reach on the stage: a drawing's cards, or a slide of cards' tiles
const CARDS = ".react-flow__node, .mm-cards [data-card]";


export function Player({ deck, start, hash = false, focus = false, view: first = "full", slide: held, step: build, playing: run, bar = true, tools, onTitle, onMove,
}: PlayerProps) {
  // The opening slide: `start`, else the hash's (read only in a browser), else the first
  const named = held !== undefined ? held + 1 : hash && start === undefined && typeof location !== "undefined" && location.hash.length > 1
    ? Number(location.hash.slice(1)) : start;
  const [place, setPlace] = useState<Place>(() => ({ slide: (named ?? 1) - 1, step: build ?? 0 }));
  const at = fit(deck, place);
  const setAt = (to: Place | ((a: Place) => Place)) => setPlace((a) => typeof to === "function" ? to(fit(deck, a)) : to);
  const [full, setFull] = useState(() => named !== undefined && hash || first === "full");
  const [chosenLayout, setLayout] = useState<Layout>(first === "grid" ? "grid" : "stack");
  const [tight, setTight] = useState(false);
  const layout = tight ? "grid" : chosenLayout;
  const chosen = useRef(first === "grid" || first === "stack");
  const name = `mm${useId().replace(/[^\w-]/g, "")}`;
  const tiles = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(!!run);
  const [still, setStill] = useState(false);
  const slide = deck.slides[at.slide]!;
  // How the slide comes in, and from which side: forward from the right, back from the left
  const last = useRef(at.slide);
  useEffect(() => { last.current = at.slide; }, [at.slide]);
  const entry = { className: `mm-enter-${slide.transition}`, style: { "--mm-way": at.slide < last.current ? -1 : 1 } as CSSProperties };
  const morph = slide.transition === "morph";
  const now = frame(slide, at.step);

  // The card the reader looks at closely, until the next move; picked again, or the ground, back
  const [look, setLook] = useState<{ id: string; at: string }>();
  const here = `${at.slide}.${at.step}`;
  const near = look?.at === here ? look.id : undefined;
  // The player keeps the keys: what had the focus (a card, a button) may leave with its slide or view
  const keep = () => root.current?.focus({ preventScroll: true });
  const onNear = (id?: string) => {
    if (id) setPlaying(false);
    setLook(id && id !== near ? { id, at: here } : undefined);
    keep();
  };

  // A slide of cards: the card open on it, the one the reader opened, else its step's
  const of = useMemo(() => slide.layout === "cards" && slide.nodes.length ? tree(slide) : undefined, [slide]);
  const open = of ? near ?? opened(of, slide, at.step) : ROOT;
  // The card picked on a slide of cards, told in the caption
  const [card, setCard] = useState<string>();
  useEffect(() => setCard(undefined), [at.slide]);
  const picked = of && card ? of.entries.get(card) : undefined;
  const enter = (id: string) => {
    setPlaying(false);
    setLook({ id, at: here });
    keep();
  };
  // Back from the card looked at, else out of the full screen
  const back = () => {
    if (open !== ROOT) enter(of!.entries.get(open)!.parent!);
    else if (near && !of) onNear();
    else show(false, at.slide);
  };

  // The card on the stage beside the one with the focus, in order; the first, when none has it
  const beside = (by: number) => {
    const cards = [...root.current!.querySelectorAll<HTMLElement>(CARDS)].filter((c) => c.tabIndex === 0);
    const from = cards.indexOf(document.activeElement as HTMLElement);
    (from < 0 ? cards[0] : cards[from + by])?.focus({ preventScroll: true });
  };

  // On mount: the reader's motion setting
  useEffect(() => { setStill(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  // The overview's layout follows the player's own shape (not the window's: it may sit in a
  // column) until the reader picks one; and the player takes the focus when asked
  useEffect(() => {
    const el = root.current!;
    if (focus) el.focus();
    const sized = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect();
      setTight(width < TIGHT);
      if (!chosen.current) setLayout(width < NARROW || height > width ? "grid" : "stack");
    });
    sized.observe(el);
    return () => sized.disconnect();
  }, [focus]);

  // The address names the open slide; none, the overview
  useEffect(() => {
    if (hash) history.replaceState(null, "", full ? `#${at.slide + 1}` : location.pathname + location.search);
  }, [hash, at.slide, full]);

  // A host moves the player, and follows along
  useEffect(() => { if (held !== undefined) setPlace({ slide: held, step: build ?? 0 }); }, [held, build]);
  useEffect(() => { if (run !== undefined) setPlaying(run); }, [run]);
  const moved = useRef(onMove);
  moved.current = onMove;
  useEffect(() => { moved.current?.({ ...at, full, playing }); }, [at.slide, at.step, full, playing]);

  // Playing steps on at the deck's pace, and stops at the end
  useEffect(() => {
    if (!playing || !deck.pace) return;
    const timer = setInterval(() => setPlace((a) => {
      const next = step(deck, fit(deck, a), 1);
      if (next === a) setPlaying(false);
      return next;
    }), deck.pace * 1000);
    return () => clearInterval(timer);
  }, [playing, deck]);

  // Keys move through the deck while it has the focus
  const keys: Record<string, () => void> = {
    ArrowRight: () => setAt((a) => step(deck, a, 1)), " ": () => setAt((a) => step(deck, a, 1)),
    PageDown: () => setAt((a) => step(deck, a, 1)), ArrowLeft: () => setAt((a) => step(deck, a, -1)),
    PageUp: () => setAt((a) => step(deck, a, -1)),
    Home: () => setAt({ slide: 0, step: 0 }), End: () => setAt({ slide: deck.slides.length - 1, step: 0 }),
    p: () => setPlaying((p) => !p), Escape: back, Backspace: back,
    ArrowDown: () => beside(1), ArrowUp: () => beside(-1),
  };

  // In the overview: a pick moves by one, or by a row of tiles
  const pick = (slide: number) => setAt({ slide: Math.max(0, Math.min(deck.slides.length - 1, slide)), step: 0 });
  const row = () => tiles.current ? getComputedStyle(tiles.current).gridTemplateColumns.split(" ").length : 1;
  const picks: Record<string, () => void> = {
    ArrowRight: () => pick(at.slide + 1), ArrowLeft: () => pick(at.slide - 1),
    ArrowDown: () => pick(at.slide + row()), ArrowUp: () => pick(at.slide - row()),
    Home: () => pick(0), End: () => pick(deck.slides.length - 1), Enter: () => show(true, at.slide),
  };
  // A sideways swipe on the stage steps on or back
  const touched = useRef<{ x: number; y: number }>();
  const swiped = (e: PointerEvent) => {
    const from = touched.current;
    touched.current = undefined;
    if (!from) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy)) setAt((a) => step(deck, a, dx < 0 ? 1 : -1));
  };
  const press = (e: KeyboardEvent) => {
    const card = full ? (e.target as Element).closest<HTMLElement>(CARDS) : null;
    const closer = () => of ? enter(card!.dataset.card!) : onNear(card!.dataset.id);
    const map = card ? { ...keys, Enter: closer } : full ? keys : picks;
    if (e.altKey || e.ctrlKey || e.metaKey || !map[e.key]) return;
    e.preventDefault();
    if (card && !e.key.match(/^Arrow(Up|Down)$/)) keep();
    map[e.key]!();
  };

  // Full screen or the overview opened at a slide, zooming between the picked slide's art and the
  // stage where the browser can (a view transition); playing stops
  function show(open: boolean, slide: number) {
    setPlaying(false);
    keep();
    const doc = document as Document & { startViewTransition?: (swap: () => void) => { finished: Promise<void> } };
    if (still || open === full || !doc.startViewTransition) {
      pick(slide);
      return setFull(open);
    }
    // A transition snapshots the page: the pick lands before it, the swap inside it
    flushSync(() => pick(slide));
    const swap = () => flushSync(() => setFull(open));
    const root = document.documentElement;
    root.classList.add("mm-zooming");
    doc.startViewTransition(swap).finished.finally(() => root.classList.remove("mm-zooming"));
  }

  // A view picked in the bar: full screen, or the overview laid out as asked
  function see(to: Seen) {
    if (to !== "full") {
      chosen.current = true;
      setLayout(to);
    }
    show(to === "full", at.slide);
  }

  // The way to where the reader is: the overview, the slide, then the cards opened on it
  const trail: Crumb[] = [{ label: "Overview", go: () => show(false, at.slide) }];
  if (full) {
    trail.push({ label: slide.title, go: () => of ? enter(ROOT) : onNear() });
    if (of) for (const id of line(of, open).reverse().slice(1)) trail.push({ label: of.entries.get(id)!.title, go: () => enter(id) });
    else if (near) trail.push({ label: slide.nodes.find((n) => n.id === near)?.label ?? near });
  }
  delete trail.at(-1)!.go;

  // Full screen: the stage (the drawing alone, kept clean; a slide that draws nothing shows its
  // body instead), the caption under it
  const told = !slide.nodes.length && !!slide.body;
  // Only a finger or a pen swipes (a mouse drag selects text); a second finger makes it a pinch
  const down = (e: PointerEvent) => {
    touched.current = e.isPrimary && e.pointerType !== "mouse" ? { x: e.clientX, y: e.clientY } : undefined;
  };
  const up = (e: PointerEvent) => { if (e.isPrimary) swiped(e); };
  const stage = <div className="mm-full" onPointerDown={down} onPointerUp={up}
    onPointerCancel={() => { touched.current = undefined; }}>
    <div style={{ viewTransitionName: `${name}-zoom` }} className={`mm-stage${told ? " mm-only-body" : ""}`}>
      {told && <div key={at.slide} {...entry} className={`mm-slide-body ${entry.className}`} dangerouslySetInnerHTML={{ __html: markdown(slide.body) }} />}
      {of && <Cards key={at.slide} entry={entry} slide={slide} of={of} frame={now} still={still} open={open} onOpen={enter}
        onOut={() => { if (open !== ROOT) back(); }} onPick={setCard} />}
      {!of && slide.nodes.length > 0 && <div key={morph ? "flow" : at.slide} {...entry} className={`mm-flow ${entry.className}`}>
        <ReactFlowProvider>
          <Stage slide={slide} drawing={deck.drawing} frame={now} still={still} near={near} onNear={onNear} />
        </ReactFlowProvider>
      </div>}
    </div>
    <Caption title={slide.title} text={picked ? [picked.title, brief(picked) || picked.tally].filter(Boolean).join(": ") : now.text} slide={at.slide} slides={deck.slides.length} step={at.step} steps={slide.builds.length + 1}
      onBack={() => setAt((a) => step(deck, a, -1))} onNext={() => setAt((a) => step(deck, a, 1))} />
  </div>;

  return (
    <div className={`mm-player mm-view-${full ? "full" : layout}${bar ? "" : " mm-bare"}`} tabIndex={0} onKeyDown={press} ref={root}
      aria-roledescription="presentation" aria-label={deck.title}>
      {bar && <Bar title={deck.title} place={full ? `${at.slide + 1} / ${deck.slides.length}` : `${deck.slides.length} slide${deck.slides.length > 1 ? "s" : ""}`}
        trail={trail} seen={full ? "full" : layout} tight={tight} legend={deck.legend} tools={tools} onSee={see} onTitle={onTitle} onDone={keep} />}
      {full ? stage
        : <Overview deck={deck} layout={layout} pick={at.slide} name={name} tiles={tiles} onPick={pick} onOpen={(i) => show(true, i)} />}
    </div>
  );
}


/** A place kept within the deck (a host may swap decks under it): its slide, else the first; its
 *  step within the slide's builds. */
function fit(deck: Deck, at: Place): Place {
  const slide = clamp(deck, at.slide);
  return { slide, step: Math.max(0, Math.min(deck.slides[slide]!.builds.length, at.step | 0)) };
}


/** A slide's index kept within the deck; the first for anything else. */
function clamp(deck: Deck, n: number): number {
  return Number.isInteger(n) && n >= 0 && n < deck.slides.length ? n : 0;
}
