/** A plot as SVG in a box of any size, for the stage and for stills: thin marks on a quiet grid, its lines
 *  named at their ends where those lie apart, else in a legend. What a build can show or mark carries
 *  its item's id (`data-item`). */
import { ink } from "../glyphs";
import { text, wide } from "../lines";
import { escape } from "../markdown";
import type { Plot, Series } from "./data";


/** A value drawn: its row, its series, and where. */
export type Spot = { row: number; series: number; x: number; y: number };
/** `box`: the plot inside its axes; `turned`: bars lie on their side. */
export type Drawn = { svg: string; spots: Spot[]; box: { x: number; y: number; w: number; h: number }; turned: boolean };
/** How an item looks in a still: left out, dim, or marked. */
export type Look = { hidden?: boolean; dim?: boolean; marked?: boolean };

const INK = "var(--mm-ink, var(--site-gray-900, currentColor))";
const GRID = "var(--mm-line, color-mix(in oklab, currentColor 20%, transparent))";
const GROUND = "var(--mm-ground, var(--site-bg, transparent))";

const round = (n: number) => Math.round(n * 10) / 10;


/** `marks`: the rows a build marks, each drawn as a line across the plot with its values; `looks`: for a
 *  still, how each item looks. */
export function draw(plot: Plot, w: number, h: number, f: number, marks: string[] = [], looks?: Map<string, Look>): Drawn {
  const { kind, rows, series, at: places } = plot;
  const number = numbers(plot);
  const say = (s: string, x: number, y: number, anchor = "start", faded = true, bold = false) =>
    text(escape(s), x, y, { size: f, colour: INK, faded, bold }, anchor);
  const long = (s: string) => wide(escape(s), f);
  const item = (id: string, inner: string, extra = "") => {
    const look = looks?.get(id);
    if (look?.hidden) return "";
    return `<g data-item="${escape(id)}"${extra}${look?.dim ? ' opacity=".25"' : ""}>${inner}</g>`;
  };

  // The values' scale: from nothing for bars, and for lines that come near it
  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null).concat(plot.rules.map((r) => r.at));
  const [least, most] = [Math.min(...all), Math.max(...all)];
  const floor = kind === "bar" || least >= 0 && least <= most * .4 ? Math.min(0, least) : least;
  const marked = steps(plot.range?.[0] ?? floor, plot.range?.[1] ?? Math.max(kind === "bar" ? 0 : -Infinity, most), Math.max(2, Math.min(6, Math.floor(h / (f * 5)))));
  const [low, high] = plot.range ?? [marked[0]!, marked.at(-1)!];
  const ticks = marked.filter((t) => t >= low && t <= high);
  const said = figures(ticks);

  // Bars stand while their names fit under them, else lie on their side
  const gutter = Math.max(...said.map(long)) + f * .8;
  const band = (w - gutter) / rows.length;
  const turned = kind === "bar" && Math.max(...rows.map(long)) > band - f * .6;

  // Lines are named at their ends while those lie apart, else over the plot, as other plots of several are
  // Names under bars say what they are; numbers and dates across need a word
  const under_x = !turned && plot.x && !(kind === "bar" && rows.some((r) => !/\d/.test(r)));
  const foot = f * 1.9 + (under_x || turned && plot.y ? f * 1.6 : 0);
  const room = h - f * 2 - foot;
  const scale = (v: number, from: number, size: number) => from + (Math.max(low, Math.min(high, v)) - low) / (high - low || 1) * size;
  const last = (s: Series) => s.values.filter((v) => v !== null).at(-1) ?? 0;
  const ends = series.map((s) => scale(last(s), 0, room)).sort((a, b) => a - b);
  const names = Math.max(...series.map((s) => long(s.name))) + f * 1.2;
  const ended = kind === "line" && series.length > 1 && names < w * .3 && ends.every((e, i) => !i || e - ends[i - 1]! > f * 1.35);
  const keyed = series.length > 1 && !ended;
  const x = turned ? Math.min(w * .4, Math.max(...rows.map(long)) + f * .8) : gutter;
  // The legend, after what is measured where it fits, else in lines of its own
  const headed = plot.y && !turned ? long(plot.y) + f * 1.6 : 0;
  const keys: { s: Series; x: number; line: number }[] = [];
  if (keyed) {
    const need = (s: Series) => long(s.name) + f * 1.4;
    let [left, line] = headed + series.reduce((n, s) => n + need(s) + f * 1.2, 0) < w ? [Math.max(headed, x), 0] : [0, headed ? 1 : 0];
    for (const s of series) {
      if (left && left + need(s) > w) [left, line] = [0, line + 1];
      keys.push({ s, x: left, line });
      left += need(s) + f * 1.2;
    }
  }
  const top = (headed || keyed ? f * 2 : f) + (keys.at(-1)?.line ?? 0) * f * 1.6;
  const height = h - top - foot;
  const box = { x, y: top, w: w - x - (ended ? names : kind === "bar" && turned ? f * 3.2 : f), h: height };
  const up = (v: number) => box.y + box.h - scale(v, 0, box.h);
  const along = (v: number) => scale(v, box.x, box.w);

  // The grid, the values' axis, and what is measured, over it
  const out: string[] = [];
  ticks.forEach((t, i) => {
    const heavy = t === 0 ? 1 : .55;
    if (turned) {
      const tx = round(along(t));
      out.push(`<path d="M${tx} ${box.y}V${round(box.y + box.h)}" style="stroke:${GRID};stroke-opacity:${heavy}"/>`, say(said[i]!, tx, box.y + box.h + f * 1.4, "middle"));
    } else {
      const ty = round(up(t));
      out.push(`<path d="M${round(box.x)} ${ty}H${round(box.x + box.w)}" style="stroke:${GRID};stroke-opacity:${heavy}"/>`, say(said[i]!, box.x - f * .6, ty + f * .35, "end"));
    }
  });
  if (plot.y && !turned) out.push(say(plot.y, 0, f, "start"));
  if (plot.y && turned) out.push(say(plot.y, box.x + box.w / 2, h - f * .3, "middle"));
  if (under_x) out.push(say(plot.x, box.x + box.w / 2, h - f * .3, "middle"));
  for (const { s, x: left, line } of keys) {
    const y = line * f * 1.6;
    const key = kind === "line" ? `<path d="M${round(left)} ${round(y + f * .65)}h${f}" style="stroke:${ink(s)};stroke-width:3;stroke-linecap:round"/>`
      : `<rect x="${round(left)}" y="${round(y + f * .2)}" width="${round(f * .8)}" height="${round(f * .8)}" rx="2" style="fill:${ink(s)}"/>`;
    out.push(item(s.id, key + say(s.name, left + f * 1.4, y + f)));
  }

  // The rows across: numbers at round steps, dates and names at the rows, as many as fit
  const spots: Spot[] = [];
  const pad = kind === "scatter" ? f : 0;
  const [first, end] = places ? [Math.min(...places), Math.max(...places)] : [0, rows.length - 1];
  const across = (i: number) => {
    if (kind === "bar") return box.x + (i + .5) * box.w / rows.length;
    return box.x + pad + (end === first ? .5 : ((places ? places[i]! : i) - first) / (end - first)) * (box.w - pad * 2);
  };
  const under = (s: string, tx: number) => say(s, Math.max(long(s) / 2, Math.min(w - long(s) / 2, tx)), box.y + box.h + f * 1.4, "middle");
  if (turned) rows.forEach((r, i) => {
    const y = box.y + (i + .5) * box.h / rows.length + f * .35;
    out.push(item(r, say(cut(r, box.x - f * .8, long), box.x - f * .6, y, "end", false)));
  });
  else if (places && !plot.dated) {
    const few = steps(first, end, Math.max(2, Math.min(8, Math.floor(box.w / (f * 5))))).filter((t) => t >= first && t <= end);
    const own = places.length <= 10 && places.every((_, i) => !i || Math.abs(across(i) - across(i - 1)) > long(rows[i]!) + f);
    for (const t of own ? places : few) out.push(under(String(Number(t.toPrecision(6))), box.x + pad + (t - first) / (end - first || 1) * (box.w - pad * 2)));
  } else {
    let clear = -Infinity;
    rows.forEach((r, i) => {
      const [tx, half] = [across(i), long(r) / 2];
      if (tx - half < clear) return;
      out.push(kind === "bar" ? item(r, under(r, tx)) : under(r, tx));
      clear = tx + half + f * .8;
    });
  }

  // The marks
  if (kind === "bar") {
    const slot = (turned ? box.h : box.w) / rows.length;
    const thick = Math.min(f * 2.2, (slot * .72 - 2 * (series.length - 1)) / series.length);
    const whole = thick * series.length + 2 * (series.length - 1);
    const values = all.map(number);
    const told = turned ? thick >= f * .8 : series.length === 1 || Math.max(...values.map(long)) < thick;
    series.forEach((s, n) => {
      const bars = s.values.map((v, i) => {
        if (v === null) return "";
        const side = (turned ? box.y : box.x) + (i + .5) * slot - whole / 2 + n * (thick + 2);
        const [zero, tip] = turned ? [along(0), along(v)] : [up(0), up(v)];
        spots.push({ row: i, series: n, ...(turned ? { x: tip, y: side + thick / 2 } : { x: side + thick / 2, y: tip }) });
        const label = !told || rows.length * series.length > 24 ? "" : turned ? say(number(v), tip + (v < 0 ? -f * .4 : f * .4), side + thick / 2 + f * .35, v < 0 ? "end" : "start", false)
          : say(number(v), side + thick / 2, v < 0 ? tip + f * 1.1 : tip - f * .4, "middle", false);
        return item(rows[i]!, `<path class="mm-bar-mark" d="${bar(side, thick, zero, tip, turned)}" style="fill:${ink(s)};transform-origin:${turned ? "0" : "50%"} ${turned ? "50%" : v < 0 ? "0" : "100%"}"/>${label}`);
      });
      out.push(item(s.id, bars.join("")));
    });
  } else series.forEach((s, n) => {
    const dots = s.values.flatMap((v, i) => v === null ? [] : [{ row: i, series: n, x: across(i), y: up(v) }]);
    spots.push(...dots);
    const r = kind === "scatter" ? rows.length > 200 ? 3 : 5 : 4;
    const dot = (d: Spot) => `<circle cx="${round(d.x)}" cy="${round(d.y)}" r="${r}" style="fill:${ink(s)};stroke:${GROUND};stroke-width:2"/>`;
    if (kind === "scatter") return void out.push(item(s.id, dots.map(dot).join("")));
    // A gap in the values is a gap in the line
    let pen = "M";
    const line = s.values.map((v, i) => { const d = v === null ? "" : `${pen}${round(across(i))} ${round(up(v))}`; pen = v === null ? "M" : "L"; return d; }).join("");
    const tail = dots.at(-1);
    out.push(item(s.id, `<path class="mm-line-mark" pathLength="1" d="${line}" style="fill:none;stroke:${ink(s)};stroke-linejoin:round;stroke-linecap:round"${looks ? ' stroke-width="2.5"' : ""}/>`
      + (rows.length <= 12 ? dots : tail ? [tail] : []).map(dot).join("") + (ended && tail ? say(s.name, tail.x + f * .8, tail.y + f * .35, "start", false) : "")));
  });

  // Values to compare with, by name
  for (const { at, label } of plot.rules) if (at >= low && at <= high) out.push(turned
    ? `<path d="M${round(along(at))} ${box.y}V${round(box.y + box.h)}" style="stroke:${INK};stroke-opacity:.6;stroke-width:1.5;stroke-dasharray:6 4"/>${halo(say(label, along(at) + f * .4, box.y + f, "start"))}`
    : `<path d="M${round(box.x)} ${round(up(at))}H${round(box.x + box.w)}" style="stroke:${INK};stroke-opacity:.6;stroke-width:1.5;stroke-dasharray:6 4"/>${halo(say(label, box.x + f * .4, up(at) - f * .4, "start"))}`);

  // A row marked: a line at it, and each value there that has room
  if (kind !== "bar") for (const id of marks) {
    const i = rows.indexOf(id);
    if (i < 0 || looks && !looks.get(id)?.marked) continue;
    const tx = across(i);
    const flip = tx > box.x + box.w - f * 5;
    let clear = -Infinity;
    const told = spots.filter((s) => s.row === i).sort((a, b) => a.y - b.y).map((s) => {
      const ring = `<circle cx="${round(s.x)}" cy="${round(s.y)}" r="6" style="fill:${ink(series[s.series]!)};stroke:${INK};stroke-width:2"/>`;
      if (s.y - clear < f * 1.3) return ring;
      clear = s.y;
      return ring + halo(say(number(series[s.series]!.values[i]!), s.x + (flip ? -f * .8 : f * .8), s.y - f * .45, flip ? "end" : "start", false, true));
    });
    out.push(item(id, `<path d="M${round(tx)} ${box.y}V${round(box.y + box.h)}" style="stroke:${INK};stroke-opacity:.5"/>${told.join("")}`, ' class="mm-at"'));
  }
  return { svg: out.join(""), spots, box, turned };
}


/** Its values as people read them, all to the finest one's place, up to the third. */
export function numbers({ series }: Plot): (v: number) => string {
  const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null);
  const places = Math.min(Math.max(...all.map((v) => String(v).split(".")[1]?.length ?? 0)), Math.max(...all.map(Math.abs)) >= 100 ? 1 : 3);
  return (v) => v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
}


/** Values of one axis, all to the same place: short from ten thousand on. */
function figures(ticks: number[]): string[] {
  const big = Math.max(...ticks.map(Math.abs)) >= 10000;
  if (big) return ticks.map((t) => t.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 }));
  const step = Math.abs((ticks[1] ?? 1) - (ticks[0] ?? 0)) || 1;
  const places = Math.max(0, Math.min(6, -Math.floor(Math.log10(step) + 1e-9) + (/^0*25/.test(step.toFixed(8).replace(/[.]/, "").replace(/0+$/, "")) ? 1 : 0)));
  return ticks.map((t) => t.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places }));
}


/** Round values from at or under `low` to at or over `high`, about `count` apart. */
function steps(low: number, high: number, count: number): number[] {
  if (high <= low) [low, high] = [low - (Math.abs(low) || 1) * .5, low + (Math.abs(low) || 1) * .5];
  const rough = (high - low) / count;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * ten).find((s) => s >= rough * .999)!;
  const from = Math.floor(low / step + 1e-9);
  return Array.from({ length: Math.ceil(high / step - 1e-9) - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
}


/** A bar from the zero line to its value, its far end rounded. */
function bar(side: number, thick: number, zero: number, tip: number, turned: boolean): string {
  const way = Math.sign(tip - zero) || 1;
  const r = Math.min(4, Math.abs(tip - zero), thick / 2);
  const [a, b, z, t, i] = [side, side + thick, zero, tip, tip - way * r].map(round) as [number, number, number, number, number];
  const [c, d] = [round(side + r), round(side + thick - r)];
  return turned ? `M${z} ${a}H${i}Q${t} ${a} ${t} ${c}V${d}Q${t} ${b} ${i} ${b}H${z}Z` : `M${a} ${z}V${i}Q${a} ${t} ${c} ${t}H${d}Q${b} ${t} ${b} ${i}V${z}Z`;
}


/** Words kept readable over what they cross. */
function halo(said: string): string {
  return `<g style="paint-order:stroke;stroke:${GROUND};stroke-width:4;stroke-linejoin:round">${said}</g>`;
}


function cut(s: string, w: number, long: (s: string) => number): string {
  let kept = s;
  while (kept.length > 1 && long(kept === s ? s : `${kept}…`) > w) kept = kept.slice(0, -1);
  return kept === s ? s : `${kept.trimEnd()}…`;
}
