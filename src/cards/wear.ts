/** The words a person uses for an icon or a color, as `look.yaml` takes them. */
import { COLORS, icon_of, ICONS, ink_of } from "../../vendor/mnd-cards";


/** An icon by its word, or which there are. */
export function icon_words(word: string): { name?: string; hint: string } {
  const name = icon_of(word);
  return { ...(name && { name }), hint: `The icons are ${Object.keys(ICONS).join(", ")}; the colors ${COLORS.join(", ")}` };
}


/** A color by its name, as a key to spread. */
export const color_of = (word: string) => (COLORS as readonly string[]).includes(word.toLowerCase()) ? ink_of(word) : undefined;
