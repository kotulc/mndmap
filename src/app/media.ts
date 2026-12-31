/** What a site shows besides its presentations, kind by kind: the diagrams and the images on its pages, and the charts on its
 *  slides. A kind is a deck, a slide for each thing, so one opened is large and the next is one key away. */
import { where } from "../cards/live";
import { parsed, named_in } from "../cards/system";
import { visual, type VisualOptions } from "../cards/visual";
import { check, type Deck, type Slide } from "../deck";
import type { Medium } from "../library";

export const KINDS = { diagrams: { title: "Diagrams", icon: "about_graph", colour: 1 }, charts: { title: "Charts", icon: "about_chart", colour: 3 }, images: { title: "Images", icon: "content_image", colour: 5 } } as const;
export type Kind = keyof typeof KINDS;
export const is_kind = (said: string | null): said is Kind => !!said && said in KINDS;

/** Nothing plays by itself among things that do not follow from one another. */
const deck_of = (title: string, slides: Slide[]): Deck | undefined => slides.length ? { ...check({ title, pace: 0, slides: [{ title }] }), slides } : undefined;
const link_of = ({ page, on }: Medium) => page ? { link: { title: on ? `On the page ${on}` : "On its page", url: page } } : {};

/** The images as a deck. */
export function images(media: readonly Medium[]): Deck | undefined {
  const slides = media.flatMap((m) => m.kind === "image" ? [{ title: m.title, ...(m.text && { text: m.text }), layout: "figure", image: m.url, alt: m.title, ...link_of(m) }] : []);
  return slides.length ? check({ title: KINDS.images.title, pace: 0, slides }) : undefined;
}

/** The diagrams as a deck, each drawn from the cards of its site; one that cannot be drawn is left out. */
export async function diagrams(media: readonly Medium[]): Promise<Deck | undefined> {
  const reads = new Map<string, Promise<ReturnType<typeof parsed>>>();
  const system_at = (at: string) => {
    if (!reads.has(at)) reads.set(at, fetch(at).then((r) => r.ok ? r.text() : "").then(parsed).catch(() => null));
    return reads.get(at)!;
  };
  const slides = await Promise.all(media.map(async (m): Promise<Slide[]> => {
    if (m.kind !== "diagram") return [];
    const system = await system_at(m.system);
    if (!system) return [];
    try {
      const id = (name: string) => named_in(system, name)?.id ?? name;
      const { cards, inside, of, ...said } = m.shows as VisualOptions;
      const shows = { ...said, ...(cards && { cards: cards.map((c) => id(String(c))) }), ...(inside && { inside: id(String(inside)) }), ...(of && { of: id(String(of)) }) };
      const [slide] = visual(system, { ...shows, title: m.title, ...(m.text && { text: m.text }) }).slides;
      return [{ ...slide!, ...link_of(m), ...(system.reader && { live: { reader: new URL(system.reader, m.system).href, at: where(system, shows) } }) }];
    } catch { return []; }
  }));
  return deck_of(KINDS.diagrams.title, slides.flat());
}

/** The slides of a site's decks that plot numbers, each drawn whole, with where it is from. */
export function charts(decks: readonly { deck: Deck; page?: string }[]): Deck | undefined {
  return deck_of(KINDS.charts.title, decks.flatMap(({ deck, page }) => deck.slides.filter((s) => s.plot).map((s) => ({ ...s, builds: [], ...(page && !s.link && { link: { title: `From ${deck.title}`, url: page } }) }))));
}
