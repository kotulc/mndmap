/** The motion between two drawings: nodes both share move and resize from where they were to where
 *  they go, those leaving stay drawn (to fade) until the move lands. */
import { useEffect, useRef, useState } from "react";
import type { Box } from "../layout";


/** The boxes drawn while `target` is moved to over `ms`, and the boxes leaving it. */
export function useMorph(target: Map<string, Box>, ms: number) {
  const [drawn, setDrawn] = useState(target);
  const [leaving, setLeaving] = useState(new Map<string, Box>());
  const was = useRef(target);
  // Read as a move starts: a change of pace alone moves nothing
  const pace = useRef(ms);
  pace.current = ms;

  useEffect(() => {
    const from = was.current;
    if (from === target) return;
    const ms = pace.current;
    setLeaving(new Map([...from].filter(([id]) => !target.has(id))));
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ms ? ease(Math.min(1, (now - start) / ms)) : 1;
      const next = t < 1 ? new Map([...target].map(([id, to]) => [id, mix(from.get(id) ?? to, to, t)] as const)) : target;
      was.current = next;
      setDrawn(next);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setLeaving(new Map());
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return { drawn, leaving };
}


/** A box `t` of the way from `a` to `b`. */
function mix(a: Box, b: Box, t: number): Box {
  const at = (p: number, q: number) => p + (q - p) * t;
  return { x: at(a.x, b.x), y: at(a.y, b.y), w: at(a.w, b.w), h: at(a.h, b.h) };
}

/** Ease in and out (a sine). */
function ease(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}
