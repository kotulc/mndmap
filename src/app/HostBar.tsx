/** The player's bar handed to the page holding the app (mndsite's ribbon), as data: the page draws it
 *  and says what was pressed (mndsite `components/AppBar.jsx` lists the messages). */
import { useEffect, useRef } from "react";
import type { BarProps, Seen } from "../player/Bar";
import { VIEWS } from "../player/Bar";
import { Legend } from "../player/Legend";


/** A tool of the app's own: `icon` is a path on a 16 by 16 grid. */
export type Tool = { id: string; label: string; icon: string; pressed?: boolean; run: () => void };


export function HostBar({ title, place, trail, seen, tight, legend, own, onSee, onTitle }: BarProps & { own: Tool[] }) {
  // The views say where the overview is and the caption names the slide, so the trail starts at a card opened
  const steps = trail.length > 2 ? trail.slice(1) : [];
  const views = VIEWS.filter(([to]) => !tight || to !== "stack");
  const said = JSON.stringify({
    type: "mnd:bar", title, rename: !!onTitle,
    trail: steps.map(({ label, go }, i) => ({ label, ...(go && { id: `trail:${i}` }) })),
    tools: [{ id: "place", label: place },
      ...views.map(([to, label, , icon]) => ({ id: `see:${to}`, label, icon, grid: 16, pressed: seen === to })),
      ...own.map(({ id, label, icon, pressed }, i) => ({ id, label, icon, grid: 16, pressed, group: !i }))],
  });
  useEffect(() => { parent.postMessage(JSON.parse(said), location.origin); }, [said]);

  const act = useRef<(m: { type?: string; id?: string; title?: string }) => void>(() => {});
  act.current = ({ type, id = "", title }) => {
    if (type === "mnd:rename" && title) return onTitle?.(title);
    if (type !== "mnd:press") return;
    const [kind, what] = id.split(":");
    if (kind === "see") onSee(what as Seen);
    else if (kind === "trail") steps[Number(what)]?.go?.();
    else own.find((t) => t.id === id)?.run();
  };
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.origin === location.origin && e.source === parent && e.data) act.current(e.data); };
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, []);

  return seen === "full" && legend.length > 0
    ? <details className="mm-key mm-key-over"><summary title="What the colours mean">Key</summary><Legend rows={legend} /></details> : null;
}
