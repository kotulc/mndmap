/** The player's bar, one line: the way to where the reader is, from the deck's name; the place in the deck; the views to
 *  switch between (the overview's grid and stack, and full screen), as icons, with the deck's key in full screen when it has one;
 *  before them, where the slide draws a system, Explore, which opens it in MndFlow's reader; then the host's own tools. A player in a page offers Present in place of the views, and presented over it, a Close beside them. */
import type { KeyboardEvent, ReactNode } from "react";
import type { Row } from "../deck";
import { Legend } from "./Legend";
import type { Layout } from "./Overview";


export type Seen = "full" | Layout;

/** A step on the way to where the reader is; `go` goes back to it, the last has none. */
export type Crumb = { label: string; go?: () => void };

export type BarProps = {
  place: string;
  trail: Crumb[];
  seen: Seen;
  /** No room for a stack: it is not offered. */
  tight: boolean;
  /** The deck's legend: a key to open in full screen (the overview's panel shows it). */
  legend: Row[];
  tools?: ReactNode;
  /** Offer the views to switch between. */
  views: boolean;
  /** The drawing shown can be moved around in: whether it is, and the way in and out. */
  live?: boolean;
  onLive?: () => void;
  /** Open over the page, and give the page back. */
  onPresent?: () => void;
  onClose?: () => void;
  onSee: (to: Seen) => void;
  /** Gives the player its keys back. */
  onDone: () => void;
};

// Each view's name and icon (16 by 16)
const VIEWS: [Seen, string, JSX.Element][] = [
  ["grid", "Grid of slides", <><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" /><rect x="9" y="1.5" width="5.5" height="5.5" rx="1" />
    <rect x="1.5" y="9" width="5.5" height="5.5" rx="1" /><rect x="9" y="9" width="5.5" height="5.5" rx="1" /></>],
  ["stack", "Stack of slides beside the one picked", <><rect x="1.5" y="1.5" width="4" height="3.5" rx="1" /><rect x="1.5" y="6.25" width="4" height="3.5" rx="1" />
    <rect x="1.5" y="11" width="4" height="3.5" rx="1" /><rect x="7.5" y="1.5" width="7" height="13" rx="1" /></>],
  ["full", "Full screen (Enter)", <><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4" /></>],
];


export function Bar({ place, trail, seen, tight, legend, tools, views, live, onLive, onPresent, onClose, onSee, onDone }: BarProps) {
  // Enter and Space press the bar's own buttons, before they are the player's
  const press = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); };
  return (
    <div className="mm-bar" onKeyDown={press}>
      <nav className="mm-trail" aria-label="Where you are">
        {trail.map(({ label, go }, i) => go ? <button key={i} type="button" onClick={go}>{label}</button>
          : <span key={i} aria-current="location">{label}</span>)}
      </nav>
      <span className="mm-place">{place}</span>
      <span className="mm-views" role="group" aria-label="View">
        {onLive && <button type="button" className="mm-word-button" aria-pressed={live} title={live ? "Back to the slide (E)" : "Move around in the system it draws, in MndFlow (E)"} onClick={onLive}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M1.5 6h4v4h-4zM10.5 1.5h4v4h-4zM10.5 10.5h4v4h-4zM5.5 8H8M10.5 3.5H8v9h2.5" /></svg>Explore
        </button>}
        {seen === "full" && legend.length > 0 && <details className="mm-key">
          <summary title="What the colours mean">Key</summary>
          <Legend rows={legend} />
        </details>}
        {views && VIEWS.filter(([to]) => !tight || to !== "stack").map(([to, label, icon]) => (
          <button key={to} type="button" aria-pressed={seen === to} aria-label={label} title={label} onClick={() => onSee(to)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>{icon}</svg>
          </button>
        ))}
        {onPresent && <button type="button" className="mm-word-button" title="Open over the whole window" onClick={onPresent}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>{VIEWS[2]![2]}</svg>Present
        </button>}
        {onClose && <button type="button" className="mm-word-button" title="Back to the page (Esc)" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg><span>Close</span>
        </button>}
      </span>
      {tools && <span className="mm-tools" onClick={onDone}>{tools}</span>}
    </div>
  );
}
