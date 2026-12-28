/** A plot on the stage: drawn to fit it, its lines drawn in as they come, and the values under the
 *  pointer told. */
import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Slide } from "../deck";
import type { Frame } from "../frame";
import { ink } from "../glyphs";
import { draw, numbers, type Spot } from "../plot/draw";
import { looks, marks } from "../plot/looks";
import { useSize } from "./size";


// How far from a point the pointer still finds it, in a scatter
const REACH = 40;


export function Plot({ slide, frame }: { slide: Slide; frame: Frame }) {
  const plot = slide.plot!;
  const [host, { w, h }] = useSize<HTMLDivElement>();
  const number = useMemo(() => numbers(plot), [plot]);
  const svg = useRef<SVGSVGElement>(null);
  const f = Math.max(12, Math.min(20, w / 58, h / 26));
  const drawn = useMemo(() => w && h ? draw(plot, w, h, f, marks(slide)) : undefined, [plot, slide, w, h, f]);
  const look = useMemo(() => looks(slide, frame), [slide, frame]);

  // Looks go on as classes, before the browser paints, so what changes moves there
  useLayoutEffect(() => {
    for (const el of svg.current?.querySelectorAll<SVGElement>("[data-item]") ?? []) {
      const l = look.get(el.dataset.item!);
      el.classList.toggle("mm-hidden", !!l?.hidden);
      el.classList.toggle("mm-unlit", !!l?.dim);
      el.classList.toggle("mm-marked", !!l?.marked);
    }
  }, [drawn, look]);

  // What the pointer is at: a row, or in a scatter one point
  const [at, setAt] = useState<Spot[]>([]);
  const seen = (s: Spot) => !look.get(plot.series[s.series]!.id)?.hidden && !look.get(plot.rows[s.row]!)?.hidden;
  const over = (e: PointerEvent) => {
    if (!drawn) return;
    const { left, top } = host.current!.getBoundingClientRect();
    const [x, y] = [e.clientX - left, e.clientY - top];
    const { box } = drawn;
    if (x < (drawn.turned ? 0 : box.x - f) || x > box.x + box.w + f || y < box.y - f || y > box.y + box.h + f * 2) return setAt([]);
    const spots = drawn.spots.filter(seen);
    const far = (s: Spot) => plot.kind === "scatter" ? Math.hypot(s.x - x, s.y - y) : Math.abs(drawn.turned ? s.y - y : s.x - x);
    const near = spots.reduce<Spot | undefined>((a, s) => !a || far(s) < far(a) ? s : a, undefined);
    if (!near || plot.kind === "scatter" && far(near) > REACH) return setAt([]);
    if (at[0]?.row === near.row && (plot.kind !== "scatter" || at[0].series === near.series)) return;
    setAt(plot.kind === "scatter" ? [near] : spots.filter((s) => s.row === near.row));
  };
  const shown = at.filter(seen);
  const tip = shown[0] && drawn && { x: Math.max(...shown.map((s) => s.x)), y: Math.min(...shown.map((s) => s.y)) };

  return (
    <div className="mm-plot" ref={host} onPointerMove={over} onPointerDown={over} onPointerLeave={() => setAt([])}>
      {drawn && <svg ref={svg} width={w} height={h} role="img" aria-label={slide.title} dangerouslySetInnerHTML={{ __html: drawn.svg }} />}
      {tip && plot.kind === "line" && <i className="mm-plot-at" style={{ left: tip.x, top: drawn!.box.y, height: drawn!.box.h }} />}
      {tip && <div className="mm-plot-tip" style={{ top: Math.max(0, tip.y - 10), ...(tip.x > w * .6 ? { right: w - Math.min(...shown.map((s) => s.x)) + 14 } : { left: tip.x + 14 }) }}>
        <small>{plot.kind === "bar" ? plot.rows[shown[0]!.row] : `${plot.x} ${plot.rows[shown[0]!.row]}`}</small>
        {shown.map((s) => <div key={s.series}><i style={{ background: ink(plot.series[s.series]!) }} />
          <b>{number(plot.series[s.series]!.values[s.row]!)}</b><span>{plot.series[s.series]!.name}</span></div>)}
      </div>}
    </div>
  );
}
