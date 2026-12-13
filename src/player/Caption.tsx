/** What a stop says, under its stage: its title, the line of the step shown, and its steps as dots
 *  between back and next. The player's own, and any host's that plays a deck on its own stage (inside
 *  an element marked `.mm-motion`, which gives it its colours). */
import type { ReactNode } from "react";


export type CaptionProps = {
  title: string;
  text: string;
  /** The step shown, from 0, of `steps` (the builds and the opening). */
  step: number;
  steps: number;
  onBack: () => void;
  onNext: () => void;
  /** A host's own controls, after next. */
  children?: ReactNode;
};


export function Caption({ title, text, step, steps, onBack, onNext, children }: CaptionProps) {
  return (
    <div className="mm-caption">
      <h2 className="mm-title">{title}</h2>
      <p className="mm-text" key={`${title}.${step}`} aria-live="polite">{text}</p>
      <div className="mm-steps">
        <button type="button" aria-label="Back" onClick={onBack}>‹</button>
        <span aria-hidden>
          {Array.from({ length: steps }, (_, i) => <i key={i} className={i <= step ? "mm-done" : ""} />)}
        </span>
        <button type="button" aria-label="Next" onClick={onNext}>›</button>
        {children}
      </div>
    </div>
  );
}
