import { useEffect, useState } from "react";


/** The theme of the page holding the app: `?theme=` says it on opening, and the page tells of each
 *  change (mndsite's `layout: app`). Standing alone, the app follows the reader's light or dark. */
const SUITE = ["light", "dark", "modern", "neo"];


/** Whether the page holding the app draws its bar: said on opening (`?bar=host`), and as its room changes. */
export function useHostBar(): boolean {
  const [taken, setTaken] = useState(() => parent !== window && new URLSearchParams(location.search).get("bar") === "host");
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (parent !== window && e.origin === location.origin && e.data?.type === "mnd:bar-taken") setTaken(!!e.data.taken);
    };
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, []);
  return taken;
}


export function follow_host(): void {
  const wear = (name: unknown) => {
    if (typeof name === "string" && SUITE.includes(name)) document.documentElement.dataset["theme"] = name;
  };
  wear(new URLSearchParams(location.search).get("theme"));
  addEventListener("message", (e) => {
    if (e.origin === location.origin && e.data?.type === "mnd:theme") wear(e.data.theme);
  });
}
