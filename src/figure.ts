/** A figure (docs/configure/plots.md): a picture shown whole, and notes at places on it, numbered. Each note is an
 *  item a build can show or mark. */
import { escape, safe } from "./markdown";


/** `at`: the note's place, in hundredths of the picture across and down; `label` beside it, `text` under
 *  the picture when a build shows or marks it. */
export type Note = { id: string; at: [number, number]; label: string; text: string };
/** `before`: an older picture of the same thing, wiped over this one; `names`: what each of the two is called. */
export type Figure = { src: string; alt: string; notes: Note[]; before?: string; names?: [string, string] };

type Raw = Record<string, unknown>;


/** The figure a slide's block describes. */
export function read_figure(raw: Raw, at: string, problems: string[]): Figure | undefined {
  const src = typeof raw.image === "string" ? raw.image.trim() : "";
  if (!src || !safe(src)) {
    problems.push(`${at}: a figure needs a picture in its section, or \`image\`: a picture's address`);
    return undefined;
  }
  const notes = (Array.isArray(raw.notes) ? raw.notes : []).flatMap((n, i): Note[] => {
    const note = (n ?? {}) as Raw;
    const place = note.at;
    if (!Array.isArray(place) || place.length !== 2 || !place.every((p) => typeof p === "number" && p >= 0 && p <= 100)) {
      problems.push(`${at}.notes[${i}].at: two numbers from 0 to 100, across and down the picture`);
      return [];
    }
    return [{ id: String(note.id ?? i + 1), at: place as [number, number], label: String(note.label ?? ""), text: String(note.text ?? note.label ?? "") }];
  });
  const before = typeof raw.before === "string" ? raw.before.trim() : "";
  if (raw.before !== undefined && (!before || !safe(before))) problems.push(`${at}.before: the older picture's address`);
  const names = Array.isArray(raw.names) && raw.names.length === 2 ? raw.names.map(String) as [string, string] : undefined;
  if (raw.names !== undefined && !names) problems.push(`${at}.names: two names, of the picture before and the one after`);
  return { src, alt: typeof raw.alt === "string" ? raw.alt : "", notes, ...(before && safe(before) && { before }), ...(names && { names }) };
}


/** The figure's picture alone, as HTML: a tile's art. */
export function image({ src, alt }: Figure): string {
  return `<img src="${escape(src)}" alt="${escape(alt)}">`;
}


/** The notes as a Markdown list, numbered as they are on the picture. */
export function noted({ notes }: Figure): string {
  return notes.map((n, i) => `${i + 1}. ${n.label && n.text !== n.label ? `**${n.label}.** ${n.text}` : n.text}`).join("\n");
}
