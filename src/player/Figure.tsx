/** A figure on the stage: its picture as large as fits, and its notes at their places, numbered. Where
 *  the stage is narrow a note shows its number alone until a build lights it, or the reader presses it. */
import { useMemo, useState } from "react";
import type { Slide } from "../deck";
import type { Frame } from "../frame";
import { looks } from "../plot/looks";
import { useSize } from "./size";
import { Wipe } from "./Wipe";


export function Figure({ slide, frame }: { slide: Slide; frame: Frame }) {
  const { src, alt, notes, before, names } = slide.figure!;
  const [host, { w, h }] = useSize<HTMLDivElement>();
  // The picture's own shape, once it has loaded; an SVG without a size has none
  const [shape, setShape] = useState(0);
  const [lost, setLost] = useState(false);
  const [picked, setPicked] = useState<string>();
  const look = useMemo(() => looks(slide, frame), [slide, frame]);
  const wide = Math.min(w, h * (shape || 1.5));

  return (
    <div className={`mm-figure-stage${w < 600 ? " mm-tight" : ""}`} ref={host}>
      {lost ? <p className="mm-figure-lost">No picture at {src}</p>
        : <div className="mm-figure-art" style={{ width: wide, height: wide / (shape || 1.5), opacity: shape ? 1 : 0 }}>
          <img src={src} alt={alt || slide.title} draggable={false} onError={() => setLost(true)}
            onLoad={(e) => setShape(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.5)} />
          {before && <Wipe before={before} names={names} />}
          {notes.map((n, i) => {
            const l = look.get(n.id);
            const state = [l?.hidden && "mm-hidden", l?.dim && "mm-unlit", (l?.marked || frame.lit.has(n.id)) && "mm-lit", picked === n.id && "mm-picked", n.at[0] > 55 && "mm-flip"];
            return <button key={n.id} type="button" className={["mm-pin", ...state].filter(Boolean).join(" ")} style={{ left: `${n.at[0]}%`, top: `${n.at[1]}%` }}
              aria-label={`${i + 1}: ${n.label || n.text}`} title={n.text} onClick={() => setPicked((p) => p === n.id ? undefined : n.id)}>
              <b>{i + 1}</b>{n.label && <span>{n.label}</span>}</button>;
          })}
        </div>}
    </div>
  );
}
