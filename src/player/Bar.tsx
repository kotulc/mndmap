/** The player's bar: the deck's title, where the reader is, and the views to switch between (the
 *  overview's grid and stack, and full screen), as icons. */
import type { Layout } from "./Overview";


export type Seen = "full" | Layout;

// Each view's icon (16 by 16) and name
const VIEWS: [Seen, string, JSX.Element][] = [
  ["grid", "Grid of slides", <><rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1" /><rect x="9" y="1.5" width="5.5" height="5.5" rx="1" />
    <rect x="1.5" y="9" width="5.5" height="5.5" rx="1" /><rect x="9" y="9" width="5.5" height="5.5" rx="1" /></>],
  ["stack", "Stack of slides beside the one picked", <><rect x="1.5" y="1.5" width="4" height="3.5" rx="1" /><rect x="1.5" y="6.25" width="4" height="3.5" rx="1" />
    <rect x="1.5" y="11" width="4" height="3.5" rx="1" /><rect x="7.5" y="1.5" width="7" height="13" rx="1" /></>],
  ["full", "Full screen (Enter)", <><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4" /></>],
];


export function Bar({ title, place, seen, onSee }: { title: string; place: string; seen: Seen; onSee: (to: Seen) => void }) {
  return (
    <div className="mm-bar">
      <span className="mm-deck-title">{title}</span>
      <span className="mm-place">{place}</span>
      <span className="mm-views" role="group" aria-label="View">
        {VIEWS.map(([to, label, icon]) => (
          <button key={to} aria-pressed={seen === to} aria-label={label} title={label} onClick={() => onSee(to)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>{icon}</svg>
          </button>
        ))}
      </span>
    </div>
  );
}
