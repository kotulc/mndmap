/** mndflow's vocabulary (`@mnd/glyphs`) as mndmap draws it: a node's icon, shape and hue, and an
 *  edge's heads, shared by the stage and stills. mndmap keeps no vocabulary of its own. */
import { drawn, GRID, HEAD_SHAPES, ID_HUES, known, paths, role_icon, STATUS_ICON, WEIGHT, type Status } from "@mnd/glyphs";
import type { Edge, Node } from "./deck";


export { drawn, GRID, WEIGHT };

/** The shapes a card is drawn in; every other role is a block, and an unlabelled node a pixel or two
 *  wide is a point (a port or a lifeline's end), drawn as nothing. */
export type Shape = "block" | "actor" | "note" | "point";


/** A node's icon path: its own, else its role's (an unknown role's is a block's). */
export function icon(n: { icon?: string; role?: string }): string {
  return paths(n.icon && known(n.icon) ? n.icon : role_icon(n.role ?? "block"));
}


/** A status's icon path (done, active, blocked, planned). */
export function status_icon(s: Status): string {
  return paths(STATUS_ICON[s]);
}


/** A node's card shape, by its role. */
export function shape(n: Node): Shape {
  if (!n.label && (n.w ?? 9) <= 2 && (n.h ?? 9) <= 2) return "point";
  return n.role === "actor" || n.role === "note" ? n.role : "block";
}


/** An item's colour, a CSS colour: an identity `colour` (1–8, the theme's `--mnd-id-N`, else its
 *  hue without the theme), else its `hue`; none when it has neither. */
export function ink(p: { colour?: number; hue?: number }): string | undefined {
  if (p.colour) return `var(--mnd-id-${p.colour}, oklch(.62 .09 ${ID_HUES[p.colour - 1]}))`;
  return p.hue === undefined ? undefined : `oklch(.62 .12 ${p.hue})`;
}

/** An item's tint for a card's fill and its stroke, in either theme; none when it has no colour. */
export function tint(p: { colour?: number; hue?: number }): { fill: string; stroke: string } | undefined {
  const stroke = ink(p);
  return stroke ? { fill: `color-mix(in oklch, ${stroke} 16%, transparent)`, stroke } : undefined;
}


export type Head = { name: string; d: string; open?: boolean; crow?: boolean };

const SHAPES = new Map(HEAD_SHAPES.map((h) => [h.name, h]));

/** A head by name; none for `none` or a name the vocabulary lacks. */
export function head(name: string): Head | undefined {
  return SHAPES.get(name);
}


/** A head as an SVG marker (on a 10x10 box, pointing along the line, turned at the start), drawn in
 *  `colour`; sized in the drawing's units, so a thick (marked) line keeps the same head; a crow's
 *  foot larger than an arrow. */
export function marker(id: string, h: Head, colour: string): string {
  const size = h.crow ? 22 : 14;
  const paint = h.open ? `fill:none;stroke:${colour};stroke-width:1.5` : `fill:${colour}`;
  return `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${size}" markerHeight="${size}" `
    + `markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="${h.d}" style="${paint}"/></marker>`;
}


/** A dash as a stroke's dash array. */
export function dashes(dash: Edge["dash"]): string | undefined {
  return dash === "dashed" ? "6 4" : dash === "dotted" ? "1.5 4" : undefined;
}
