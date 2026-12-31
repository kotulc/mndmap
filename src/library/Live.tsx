/** **A drawing, live**: MndFlow's reader in the place of a slide's picture of a system, at the same place in it. Each site with
 *  cards serves it (`reader`, in its `system.json`). The reader says when
 *  there is something to see (`mnd:ready`) and when it is left (`mnd:leave`); it is told of the page's theme (`mnd:theme`). */
import { useEffect, useRef, useState } from "react";

/** `reader`: its address. `at`: the place (`where`). `pick`: a card to open it on. */
export type LiveProps = { reader: string; at: string; pick?: string; title: string; onLeave: () => void };

// Shown by then even if the reader has not said it is ready, so that what went wrong can be read
const LATE = 6000;

// Over the picture it takes the place of, and its own look whatever styles the page has
const LOOK = { position: "absolute", zIndex: 1, inset: 0, display: "block", width: "100%", height: "100%", border: 0, transition: "opacity .25s" } as const;

const theme_of = () => document.documentElement.dataset["theme"];


/** The address the reader is opened at. */
export function address({ reader, at, pick }: Pick<LiveProps, "reader" | "at" | "pick">, theme?: string): string {
  const to = new URL(reader, document.baseURI);
  const place = new URL(at, to);
  for (const [name, value] of place.searchParams) to.searchParams.set(name, value);
  to.searchParams.set("embed", "slide");
  if (theme) to.searchParams.set("theme", theme);
  to.hash = place.hash;
  if (pick && !place.searchParams.has("in")) {
    to.searchParams.set("in", decodeURIComponent(place.hash.slice(1)).replace(/\/$|^\*$/, ""));
    to.hash = encodeURIComponent(pick);
  }
  return to.href;
}


export function Live({ onLeave, title, ...at }: LiveProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => address(at, theme_of()));
  const [ready, setReady] = useState(false);
  const leave = useRef(onLeave);
  leave.current = onLeave;
  useEffect(() => {
    const late = setTimeout(() => setReady(true), LATE);
    const hear = ({ source, data }: MessageEvent) => {
      if (source !== frame.current?.contentWindow) return;
      if (data?.type === "mnd:ready") { setReady(true); frame.current!.focus({ preventScroll: true }); }
      if (data?.type === "mnd:leave") leave.current();
    };
    addEventListener("message", hear);
    // The page changed its theme
    const watch = new MutationObserver(() => frame.current?.contentWindow?.postMessage({ type: "mnd:theme", theme: theme_of() }, new URL(src).origin));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { clearTimeout(late); removeEventListener("message", hear); watch.disconnect(); };
  }, [src]);
  return <iframe ref={frame} src={src} title={title} style={{ ...LOOK, opacity: ready ? 1 : 0 }} allow="clipboard-write" />;
}
