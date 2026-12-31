/** The page holding the app (mndsite's `layout: app`): its theme. */
import { wear } from "../library/look";


/** Look as that page does, and change as it does. */
export function follow_host(): void {
  wear(new URLSearchParams(location.search).get("theme"));
  addEventListener("message", (e) => {
    if (e.origin === location.origin && e.data?.type === "mnd:theme") wear(e.data.theme);
  });
}
