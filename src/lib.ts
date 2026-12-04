/** The library build's entry: everything `index.ts` exports, with the stylesheet the build emits
 *  beside it as `mndmap/style.css` (a page imports that; this module does not load it). */
import "./style.css";

export * from "./index";
