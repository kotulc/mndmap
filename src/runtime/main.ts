/** The script on every diagram page: the theme, then what its kind of diagram does. In a frame,
 *  links leave the frame for the host page. Loaded by a host page instead, it does nothing on its
 *  own and offers `mndmap.mount` to run a deck there. */

import { stage, type Deck } from "../render/blocks.js";
import { deck, type Run } from "./deck.js";
import { flow } from "./flow.js";
import { map, type MapState } from "./map.js";
import { setup } from "./theme.js";


/** Run `data` as a deck in `host`, which it fills; the host page sets its colours (`--mm-*`). */
export function mount(host: HTMLElement, data: Deck, run: Run = {}) {
  host.innerHTML = stage();
  deck(host.querySelector<HTMLElement>(".mm-deck")!, data, run);
}


const own = document.getElementById("mm-data");
if (own) {
  setup();
  if (document.documentElement.classList.contains("mm-embedded")) {
    document.head.appendChild(Object.assign(document.createElement("base"), { target: "_top" }));
  }
  const data = JSON.parse(own.textContent ?? "{}");
  const drawn = document.querySelector<HTMLElement>(".mm-stage");
  if (drawn && data.kind === "map") map(drawn, data as MapState);
  if (drawn && data.kind === "flow") flow(drawn);
  const decked = document.querySelector<HTMLElement>(".mm-deck");
  if (decked && data.kind === "deck") deck(decked, data.deck);
}
