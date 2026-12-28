/** A card's Markdown as HTML, for the player and the stills: raw HTML shown as text and links kept
 *  only to safe places, since a deck may come from anywhere (the app opens any `?deck=` URL). */
import { Marked } from "marked";


// Web, mail and in-site addresses; anything else (`javascript:`) is dropped
const SAFE = /^(https?:|mailto:|[/#.]|[^:]*$)/i;

const marked = new Marked({
  gfm: true,
  async: false,
  renderer: {
    html: ({ text }) => escape(text),
    link: ({ href, text }) => safe(href) ? false : escape(text),
    image: ({ href, text }) => safe(href) ? false : escape(text),
  },
});


/** Whether an address may be linked to or shown. */
export function safe(href: string): boolean {
  return SAFE.test(href);
}


/** `text` as HTML. */
export function markdown(text: string): string {
  return marked.parse(text) as string;
}


/** Text made safe inside HTML or SVG. */
export function escape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}


/** A title as an id or a file name: lower case, words joined by hyphens. */
export function slug(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "slide";
}
