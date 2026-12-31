/** A deck played, in two views: full screen (the stage, the slide's title and line under it, and
 *  where the reader is) and the overview (every slide a tile, the picked one told: a `grid` over
 *  its panel, or a `stack` beside it, by the player's shape until the reader picks one in the bar);
 *  the slide picked in one is the slide open in the other, and full screen zooms out of it. It fills its container and renders on a
 *  server (nothing reads the window until it mounts). Keys work while it has the focus (a click
 *  gives it). With `hash`, the address's hash names the open slide (`#3`), none the overview.
 *  With `embed`, it sits in a page as the stage alone, and Present opens it over the whole window
 *  with both views, until Close or Esc gives the page back.
 *
 *  | Key | Full screen | Overview |
 *  |---|---|---|
 *  | → Space PageDown | the next build, else the next slide | → the next slide, ↓ the one below |
 *  | ← PageUp | back the same way | ← the one before, ↑ the one above |
 *  | Home End | the first slide, the last | the same |
 *  | (entered) | it plays by itself until the reader moves; not for one who asks for less motion | |
 *  | P | play from here at the deck's pace (at the end, from the start), or pause | |
 *  | E | move around in the system the slide draws, in MndFlow's reader, or back to the slide | |
 *  | ↓ ↑ | the next card on the stage, the one before | by a row |
 *  | Enter | on a card: closer (opened, on a slide of cards), or back | full screen at the picked slide |
 *  | Esc Backspace | out one level: back from a card, else the overview, at this slide (presented over a page: the page) | | */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { line, opened, ROOT, tree } from "../cards/tree";
import { carded, type Deck } from "../deck";
import { covers, picture } from "../cover";
import { frame, step, type Place } from "../frame";
import { Bar, type BarProps, type Crumb, type Seen } from "./Bar";
import { Caption } from "./Caption";
import { brief } from "./Cards";
import { Live } from "../library/Live";
import { Overview, type Layout } from "./Overview";
import { Slides } from "./Slides";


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
  /** Opened over a page by the host: Close, and Esc where there is nothing nearer to leave, call it. */
  onLeave?: () => void;
  /** Part of a page: the stage alone, its views kept for when Present opens it over the window. */
  embed?: boolean;
  /** The way here from the host's own places, before the deck's name in the trail. */
  way?: Crumb[];
  /** A host's own buttons, last in the bar. */
  tools?: ReactNode;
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
// How much of a player in a page is in sight before it plays
const IN_SIGHT = .6;
// What the keys reach on the stage: a drawing's cards, or a slide of cards' tiles
const CARDS = ".react-flow__node, .mm-cards [data-card]";


export function Player({ deck, start, hash = false, focus = false, view: first = "full", slide: held, step: build, playing: run, bar = true, embed = false, tools, way = [], onLeave, onMove,
}: PlayerProps) {
  // The opening slide: `start`, else the hash's (read only in a browser), else the first
  const named = held !== undefined ? held + 1 : hash && start === undefined && typeof location !== "undefined" && location.hash.length > 1
    ? Number(location.hash.slice(1)) : start;
  const [place, setPlace] = useState<Place>(() => ({ slide: (named ?? 1) - 1, step: build ?? 0 }));
  const at = fit(deck, place);
  const placed = useRef(at);
  placed.current = at;
  const setAt = (to: Place | ((a: Place) => Place)) => setPlace((a) => typeof to === "function" ? to(fit(deck, a)) : to);
  const [full, setFull] = useState(() => embed || named !== undefined && hash || first === "full");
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

  // The system the slide draws, opened in MndFlow's reader in the slide's place, until the next move; on the card looked at
  const [live, setLive] = useState<{ at: string; pick?: string }>();
  const exploring = !!slide.live && live?.at === here;
  const explore = () => {
    setPlaying(false);
    setLive(exploring ? undefined : { at: here, ...(near && { pick: near }) });
    keep();
  };

  // A slide of cards: the card open on it, the one the reader opened, else its step's
  const of = useMemo(() => carded(slide.layout) && slide.nodes.length ? tree(slide) : undefined, [slide]);
  // On the cover, the deck's picture; its title and line are on the stage, not in the caption
  const cover = useMemo(() => covers(deck, at.slide) ? picture(deck, name) : undefined, [deck, at.slide, name]);
  const open = of ? near ?? opened(of, slide, at.step) : ROOT;
  // The card picked on a slide of cards, told in the caption
  const [card, setCard] = useState<string>();
  useEffect(() => setCard(undefined), [at.slide]);
  const picked = of && card ? of.entries.get(card) : undefined;
  /** Open a card; one with nothing inside, a name in a list, opens what lists it. */
  const enter = (id: string) => {
    const { parent, said, kids, picture } = of!.entries.get(id)!;
    setPlaying(false);
    setLook({ id: of!.rows && parent && !said && !kids.length && !picture ? parent : id, at: here });
    keep();
  };
  // Back from the card looked at, else out of the full screen (or, over a page, back to the page)
  const closer = open !== ROOT || !!near && !of;
  const back = () => {
    if (exploring) explore();
    else if (open !== ROOT) enter(of!.entries.get(open)!.parent!);
    else if (closer) onNear();
    else if (embed) leave();
    else if (onLeave) onLeave();
    else show(false, at.slide);
  };

  // An embedded player opened over the whole window: its dialog made modal, which lifts it over the
  // page and holds the focus, then set back in the page
  const dialog = useRef<HTMLDialogElement>(null);
  const [over, setOver] = useState(false);
  const present = () => {
    dialog.current!.close();
    dialog.current!.showModal();
    setOver(true);
    setPlaying(enters(at));
    keep();
  };
  const leave = () => {
    dialog.current!.close();
    dialog.current!.setAttribute("open", "");
    setOver(false);
    setPlaying(false);
    setFull(true);
    keep();
  };

  // The card on the stage beside the one with the focus, in order; the first, when none has it
  const beside = (by: number) => {
    const cards = [...root.current!.querySelectorAll<HTMLElement>(CARDS)].filter((c) => c.tabIndex === 0 && !c.closest(".mm-gone"));
    const from = cards.indexOf(document.activeElement as HTMLElement);
    (from < 0 ? cards[0] : cards[from + by])?.focus({ preventScroll: true });
  };

  // Entered, a deck plays by itself from where it opens, unless the host plays it, the reader asks for less
  // motion, or it is at its end already
  const enters = (from: Place) => run === undefined && deck.pace > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches && step(deck, from, 1) !== from;

  // On mount: the reader's motion setting; a player that takes the window is entered then
  useEffect(() => {
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (focus && full && !embed) setPlaying(enters(at));
  }, []);

  // In a page, it plays once most of it is in sight, and waits while it is out of it, until the reader takes over
  const waits = useRef(embed);
  useEffect(() => {
    if (!embed) return;
    const seen = new IntersectionObserver(([e]) => {
      if (waits.current && !dialog.current!.matches(":modal")) setPlaying(e!.intersectionRatio >= IN_SIGHT && enters(placed.current));
    }, { threshold: IN_SIGHT });
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, [deck]);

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
    const timer = setTimeout(() => {
      const next = step(deck, at, 1);
      if (next === at || next.slide === at.slide && next.step === at.step) setPlaying(false);
      else setPlace(next);
    }, held_for(deck, at) * 1000);
    return () => clearTimeout(timer);
  }, [playing, deck, at.slide, at.step]);

  // Moved by hand, it stops playing: the reader has it now
  const move = (by: 1 | -1) => { setPlaying(false); setAt((a) => step(deck, a, by)); };

  // Play, or pause; from the start again once at the end
  const play = () => {
    if (!playing && step(deck, at, 1) === at) setAt({ slide: 0, step: 0 });
    setPlaying(!playing);
  };

  // Keys move through the deck while it has the focus
  const keys: Record<string, () => void> = {
    ArrowRight: () => move(1), " ": () => move(1), PageDown: () => move(1), ArrowLeft: () => move(-1), PageUp: () => move(-1),
    Home: () => { setPlaying(false); setAt({ slide: 0, step: 0 }); }, End: () => { setPlaying(false); setAt({ slide: deck.slides.length - 1, step: 0 }); },
    p: play, ...(slide.live && { e: explore }), Escape: back, Backspace: back,
    ArrowDown: () => beside(1), ArrowUp: () => beside(-1),
  };

  // In the overview: a pick moves by one, or by a row of tiles
  const pick = (slide: number) => setAt({ slide: Math.max(0, Math.min(deck.slides.length - 1, slide)), step: 0 });
  const row = () => tiles.current ? getComputedStyle(tiles.current).gridTemplateColumns.split(" ").length : 1;
  const picks: Record<string, () => void> = {
    ArrowRight: () => pick(at.slide + 1), ArrowLeft: () => pick(at.slide - 1),
    ArrowDown: () => pick(at.slide + row()), ArrowUp: () => pick(at.slide - row()),
    Home: () => pick(0), End: () => pick(deck.slides.length - 1), Enter: () => show(true, at.slide),
    ...((embed || onLeave) && { Escape: onLeave ?? leave }),
  };
  // A sideways swipe on the stage steps on or back
  const touched = useRef<{ x: number; y: number }>();
  const swiped = (e: PointerEvent) => {
    const from = touched.current;
    touched.current = undefined;
    if (!from) return;
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
    if (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
  };
  const press = (e: KeyboardEvent) => {
    const card = full ? (e.target as Element).closest<HTMLElement>(CARDS) : null;
    const look = () => of ? enter(card!.dataset.card!) : onNear(card!.dataset.id);
    const map = card ? { ...keys, Enter: look } : full ? keys : picks;
    // In a page, the way out of nothing is the page's own key
    if (embed && !over && !closer && !exploring && /^(Escape|Backspace)$/.test(e.key)) return;
    if (e.altKey || e.ctrlKey || e.metaKey || !map[e.key]) return;
    e.preventDefault();
    if (card && !e.key.match(/^Arrow(Up|Down)$/)) keep();
    map[e.key]!();
  };

  // Full screen or the overview opened at a slide, zooming between the picked slide's art and the
  // stage where the browser can (a view transition); a slide entered plays from there
  function show(open: boolean, slide: number, playing = open && !full && enters({ slide, step: 0 })) {
    setPlaying(playing);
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

  // The way to where the reader is: the deck (its overview), the slide, then the cards opened on it. A deck in a page has no
  // overview, so its name leads out of the cards
  const views = !embed || over;
  const whole = () => exploring ? explore() : of ? enter(ROOT) : onNear();
  const trail: Crumb[] = [...way, { label: deck.title, go: views ? () => show(false, at.slide) : whole }];
  if (full) {
    if (views) trail.push({ label: slide.title === deck.title ? "Cover" : slide.title, go: whole });
    if (of) for (const id of line(of, open).reverse().slice(1)) trail.push({ label: of.entries.get(id)!.title, go: () => enter(id) });
    else if (near && !exploring) trail.push({ label: slide.nodes.find((n) => n.id === near)?.label ?? near });
    if (exploring) trail.push({ label: "MndFlow" });
  }
  delete trail.at(-1)!.go;

  // Full screen: the stage (the drawing alone, kept clean; a slide that draws nothing shows its
  // body instead), the caption under it
  // Only a finger or a pen swipes (a mouse drag selects text); a second finger makes it a pinch
  const down = (e: PointerEvent) => {
    touched.current = e.isPrimary && e.pointerType !== "mouse" ? { x: e.clientX, y: e.clientY } : undefined;
  };
  const up = (e: PointerEvent) => { if (e.isPrimary) swiped(e); };
  const stage = <div className="mm-full" onPointerDown={down} onPointerUp={up}
    onPointerCancel={() => { touched.current = undefined; }}>
    <div style={{ viewTransitionName: `${name}-zoom` }} className="mm-stage">
      <Slides scene={{ slide, frame: now, of, open, cover }} index={at.slide} drawing={deck.drawing} still={still} near={near} onNear={onNear}
        onOpen={enter} onOut={() => { if (open !== ROOT) back(); }} onPick={setCard} />
      {exploring && <Live key={here} {...slide.live!} {...(live!.pick && { pick: live!.pick })} title={`${slide.title}, in MndFlow`} onLeave={explore} />}
    </div>
    <Caption title={cover === undefined ? slide.title : ""} text={cover !== undefined && !at.step ? "" : picked ? [picked.title, brief(picked) || picked.tally].filter(Boolean).join(": ") : now.text} link={slide.link} slide={at.slide} slides={deck.slides.length} step={at.step} steps={slide.builds.length + 1}
      onBack={() => move(-1)} onNext={() => move(1)}>
      {deck.pace > 0 && <button type="button" className="mm-run" aria-label={playing ? "Pause" : "Play"} title={`${playing ? "Pause" : "Play"} (P)`} onClick={play}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4.5 2.5v11l9-5.5z"} /></svg>
        {playing && <span key={`${at.slide}.${at.step}`} style={{ animationDuration: `${held_for(deck, at)}s` }} />}
      </button>}
    </Caption>
  </div>;

  const said: BarProps = { place: full ? `${at.slide + 1} / ${deck.slides.length}` : `${deck.slides.length} slide${deck.slides.length > 1 ? "s" : ""}`,
    trail, seen: full ? "full" : layout, tight, legend: exploring ? [] : deck.legend, tools, views, live: exploring, onLive: full && slide.live ? explore : undefined,
    onPresent: embed && !over ? present : undefined, onClose: over ? leave : onLeave, onSee: see, onDone: keep };

  // A player that has the window needs no ring to say the keys are its own
  const player = (
    <div className={`mm-player mm-view-${full ? "full" : layout}${bar ? "" : " mm-bare"}${focus || over ? " mm-own" : ""}`} tabIndex={0} onKeyDown={press} ref={root}
      onPointerDownCapture={() => { waits.current = false; }} onKeyDownCapture={() => { waits.current = false; }}
      aria-roledescription="presentation" aria-label={deck.title}>
      {bar && <Bar {...said} />}
      {full ? stage
        : <Overview deck={deck} layout={layout} pick={at.slide} name={name} tiles={tiles} onPick={pick} onOpen={(i) => show(true, i)}
          onPlay={(i) => show(true, i, deck.pace > 0)} />}
    </div>
  );
  // The browser may close a modal dialog itself (a phone's back): the page's again then too
  return embed ? <dialog open ref={dialog} className="mm-embed" role={over ? "dialog" : "group"} aria-label={deck.title}
    onCancel={(e) => { e.preventDefault(); leave(); }} onClose={() => { if (!dialog.current!.open) leave(); }}>{player}</dialog> : player;
}


/** Seconds a step is held while playing: the deck's own pace, or, where it leaves that to us, as long as what is
 *  new takes to glance over, between the pace and a little over twice it; a cover, a picture and a title, the pace. */
function held_for(deck: Deck, at: Place): number {
  if (!deck.reads || !at.step && covers(deck, at.slide)) return deck.pace;
  const slide = deck.slides[at.slide]!;
  const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
  const said = words(frame(slide, at.step).text);
  const drawn = at.step ? 0 : slide.nodes.reduce((sum, n) => sum + words(`${n.label} ${n.body}`), 0);
  return Math.min(deck.pace * 2.2, Math.max(deck.pace, .6 + said / 5.5 + drawn / 16));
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
