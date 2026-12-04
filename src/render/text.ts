/** Text in drawings: escaping, and how wide monospace text sets. */


/** The type every drawing is set in, and how wide one character is. */
export const SIZE = 13;
export const SMALL = 11;
const CHAR = 0.6;


/** Text made safe for markup and attributes, and as plain text to a host that reads inline
 *  markdown inside markup (MDX): braces, emphasis, code and link marks become character
 *  references. */
export function esc(text: string): string {
  return text.replace(/[&<>"{}*_`[\]\\~]/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** How wide the text sets at `size`. */
export function measure(text: string, size = SIZE): number {
  return text.length * size * CHAR;
}
