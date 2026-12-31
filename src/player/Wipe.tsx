/** The picture before over the one after, wiped away by dragging, a press or the arrow keys. It lies on a picture that is
 *  already there, so the one after is an ordinary image to whatever reads the page. Its look is `.mnd-wipe` in `theme.css`,
 *  shared with mndsite's `compare` block. */
import { useState, type CSSProperties } from "react";


export function Wipe({ before, names = ["Before", "After"], start = 50 }: { before: string; names?: [string, string]; start?: number }) {
  const [at, setAt] = useState(start);
  return (
    <div className="mnd-wipe" style={{ "--at": `${at}%` } as CSSProperties}>
      <img src={before} alt="" draggable={false} />
      <span className="mnd-wipe-name" data-side="before" style={{ opacity: at < 12 ? 0 : 1 }}>{names[0]}</span>
      <span className="mnd-wipe-name" data-side="after" style={{ opacity: at > 88 ? 0 : 1 }}>{names[1]}</span>
      <i aria-hidden="true" />
      <input type="range" min="0" max="100" value={at} aria-label={`How much of "${names[0]}" to show over "${names[1]}"`}
        onChange={(e) => setAt(Number(e.currentTarget.value))} onKeyDown={(e) => e.stopPropagation()} />
    </div>
  );
}
