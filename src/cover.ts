/** A deck's cover: its first slide, when that draws nothing. Its title is set large over its line, beside
 *  a picture: the deck's `cover`, else its first drawing, so a deck never opens on a blank page. */
import type { Deck } from "./deck";
import { escape, safe } from "./markdown";
import { whole } from "./still";


/** Whether the slide at `i` is its deck's cover. */
export function covers(deck: Deck, i: number): boolean {
  return i === 0 && !deck.slides[0]!.nodes.length;
}


/** The deck's picture as HTML, its ids prefixed with `name`; "" for a deck of words alone. */
export function picture(deck: Deck, name: string): string {
  if (deck.cover && safe(deck.cover)) return `<img src="${escape(deck.cover)}" alt="">`;
  const drawn = deck.slides.find((s) => s.nodes.length);
  return drawn ? whole(drawn, `${name}-cover`, deck.drawing) : "";
}


/** `deck` with its pictures' addresses (its cover, its figures) and links resolved as the file at `base` gives them:
 *  from beside the file, or for one from `/`, under the site's `root` (`/docs`). */
export function placed(deck: Deck, base: string, root = ""): Deck {
  const at = (src: string) => new URL(/^\/(?!\/)/.test(src) ? root + src : src, base).href;
  return {
    ...deck, ...(deck.cover && { cover: at(deck.cover) }),
    slides: deck.slides.map((s) => ({
      ...s, nodes: s.nodes.map((n) => n.body.includes("![") ? { ...n, body: n.body.replace(/(!\[[^\]]*\]\(\s*)([^)\s]+)/g, (_, open: string, src: string) => open + at(src)) } : n), ...(s.figure && { figure: { ...s.figure, src: at(s.figure.src), ...(s.figure.before && { before: at(s.figure.before) }) } }), ...(s.link && { link: { ...s.link, url: at(s.link.url) } }),
    })),
  };
}
