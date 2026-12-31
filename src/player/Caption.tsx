/** What a stop says, under its stage: its title, the line of the step shown, and where that is in the
 *  deck, between back and next: a dot for each slide, the one shown drawn out and filling as it steps. The player's own, and any host's that plays a deck on its own stage (inside
 *  an element marked `.mm-motion`, which gives it its colours). */
import type { ReactNode } from "react";
import type { Link } from "../deck";


export type CaptionProps = {
  /** "" when the stage itself says it. */
  title: string;
  text: string;
  /** Where to read more, after its line. */
  link?: Link;
  /** The slide shown, from 0, of `slides`. */
  slide: number;
  slides: number;
  /** The step shown, from 0, of `steps` (the builds and the opening). */
  step: number;
  steps: number;
  onBack: () => void;
  onNext: () => void;
  /** A host's own controls, after next. */
  children?: ReactNode;
};


export function Caption({ title, text, link, slide, slides, step, steps, onBack, onNext, children }: CaptionProps) {
  return (
    <div className="mm-caption">
      {title && <h2 className="mm-title" key={`title${slide}`}>{title}</h2>}
      <p className="mm-text" key={`${slide}.${step}`} aria-live="polite">{text}</p>
      {link && <a className="mm-link" href={link.url} target="_top">{link.title}</a>}
      {/* One slide of one step has nowhere to go */}
      {(slides > 1 || steps > 1) && <div className="mm-steps">
        <button type="button" aria-label="Back" onClick={onBack}>‹</button>
        <span className="mm-dots" role="img" aria-label={`Slide ${slide + 1} of ${slides}, step ${step + 1} of ${steps}`}>
          {Array.from({ length: slides }, (_, i) => i === slide
            ? <i key={i} className="mm-here"><b style={{ width: `${(step + 1) / steps * 100}%` }} /></i>
            : <i key={i} className={i < slide ? "mm-done" : ""} />)}
        </span>
        <button type="button" aria-label="Next" onClick={onNext}>›</button>
        {children}
      </div>}
    </div>
  );
}
