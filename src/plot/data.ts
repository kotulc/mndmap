/** What a plot draws (docs/configure/plots.md): a table's rows, its first column (or the one named `x`) across and
 *  up to four others (or those named `y`) as series. Each series and each row is an item a build can
 *  show or mark: a series by its name as an id, a row by its first cell as written. */
import { slug } from "../markdown";


export type Kind = "line" | "bar" | "scatter";
export type Series = { id: string; name: string; values: (number | null)[]; colour: number };
/** `at`: where each row stands across, a number or a date's time; none for rows that are only names.
 *  `rules`: values drawn as lines over the plot, by name. */
export type Plot = {
  kind: Kind; x: string; y: string; rows: string[]; at?: number[]; dated: boolean; series: Series[];
  rules: { at: number; label: string }[]; range?: [number, number];
};

type Raw = Record<string, unknown>;

export const KINDS: Kind[] = ["line", "bar", "scatter"];
// Colours told apart side by side by every reader (the suite's first identities); more lines are two plots
const MOST = 4;
const DAY = /^\d{4}-\d{2}(-\d{2})?$/;


/** A number as people write them in tables: `4,650`, `**0.82**`, `12%`; null for an empty cell. */
export function amount(cell: string): number | null | undefined {
  const said = cell.replace(/[*_`\s]/g, "").replace(/^−/, "-");
  if (!said || said === "-" || said === "–" || said === "—") return null;
  const plain = said.replace(/%$/, "").replace(/,(?=\d{3}(\D|$))/g, "");
  return plain && Number.isFinite(Number(plain)) ? Number(plain) : undefined;
}


/** The plot a slide's block describes, over its `data` (rows of cells, the first the headings). */
export function read_plot(raw: Raw, at: string, problems: string[]): Plot | undefined {
  const table = (Array.isArray(raw.data) ? raw.data : []).filter(Array.isArray).map((r) => (r as unknown[]).map((c) => String(c ?? "").trim()));
  const [names, ...rows] = table;
  if (!names || !rows.length) {
    problems.push(`${at}: a plot needs a table in its section, or \`data\`: a CSV file's address`);
    return undefined;
  }
  const column = (name: unknown, key: string) => {
    const i = names.indexOf(String(name));
    if (i < 0) problems.push(`${at}.${key}: no column "${String(name)}"`);
    return i;
  };
  const across = raw.x === undefined ? 0 : column(raw.x, "x");
  const drawn = raw.y === undefined ? names.map((_, i) => i).filter((i) => i !== across)
    : (Array.isArray(raw.y) ? raw.y : [raw.y]).map((n) => column(n, "y"));
  if (across < 0 || drawn.includes(-1)) return undefined;
  if (!drawn.length) problems.push(`${at}: a plot needs a column of numbers beside its first`);
  if (drawn.length > MOST) problems.push(`${at}: ${drawn.length} series; at most ${MOST} can be told apart. Name them with \`y\`, or use two slides`);

  const cells = rows.map((r) => r[across] ?? "");
  const numbers = cells.map(amount);
  const dated = cells.every((c) => DAY.test(c));
  const placed = dated ? cells.map((c) => Date.parse(c)) : numbers.every((n) => typeof n === "number") ? numbers as number[] : undefined;
  const kind = raw.kind === undefined ? placed ? "line" : "bar" : raw.kind as Kind;
  if (!KINDS.includes(kind)) problems.push(`${at}.kind: one of ${KINDS.join(", ")}`);
  if (kind === "scatter" && !placed) problems.push(`${at}: a scatter needs numbers in its first column`);

  const series = drawn.map((c, i): Series => ({
    id: slug(names[c]!), name: names[c]!, colour: i % MOST + 1,
    values: rows.map((r, n) => {
      const v = amount(r[c] ?? "");
      if (v === undefined) problems.push(`${at}: "${r[c]}" is not a number (row ${n + 1}, ${names[c]})`);
      return v ?? null;
    }),
  }));
  const rules = (Array.isArray(raw.rules) ? raw.rules : []).flatMap((r) => {
    const { at: value, label } = (r ?? {}) as Raw;
    if (typeof value === "number") return [{ at: value, label: String(label ?? "") }];
    problems.push(`${at}.rules: each needs \`at\`, a number`);
    return [];
  });
  const [from, to] = Array.isArray(raw.range) && raw.range.length === 2 ? raw.range as unknown[] : [];
  const range: [number, number] | undefined = typeof from === "number" && typeof to === "number" && from < to ? [from, to] : undefined;
  if (raw.range !== undefined && !range) problems.push(`${at}.range: two numbers, the lower first`);
  return {
    kind, x: names[across]!, y: typeof raw.label === "string" ? raw.label : drawn.length === 1 ? names[drawn[0]!]! : "",
    rows: cells, ...(placed && kind !== "bar" && { at: placed }), dated, series, rules, ...(range && { range }),
  };
}


/** The plot's items, as a slide's nodes: its series, then its rows, those named once and unlike a series. */
export function items({ series, rows }: Plot): { id: string; label: string; kind: string }[] {
  const taken = new Set(series.map((s) => s.id));
  return [...series.map((s) => ({ id: s.id, label: s.name, kind: "series" })),
    ...rows.filter((r, i) => r && !taken.has(r) && rows.indexOf(r) === i && rows.lastIndexOf(r) === i).map((r) => ({ id: r, label: r, kind: "row" }))];
}


/** A CSV file's rows of cells. */
export function csv(text: string): string[][] {
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of text.replace(/^\uFEFF/, "").matchAll(/(?:"((?:[^"]|"")*)"|([^,\r\n]*))(,|\r?\n|$)/g)) {
    if (quoted === undefined && !plain && !end && !rows.at(-1)!.length) break;
    rows.at(-1)!.push(quoted === undefined ? plain!.trim() : quoted.replace(/""/g, '"'));
    if (!end) break;
    if (end !== ",") rows.push([]);
  }
  return rows.filter((r) => r.some(Boolean));
}


/** Rows of cells as a Markdown table, for a page's readers and the overview's panel. */
export function told(rows: string[][]): string {
  const line = (r: string[]) => `| ${r.map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`;
  return [line(rows[0]!), `|${rows[0]!.map(() => "---|").join("")}`, ...rows.slice(1).map(line)].join("\n");
}
