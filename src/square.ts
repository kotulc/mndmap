/** Lines squared: straight from card to card where one fits, else along the axes round what is in the way, with few
 *  corners, clear of each other and of each other's labels. */
import type { Box, Point, Route } from "./layout";


/** A line to draw between two boxes: its label's size when it has one, and what it may not leave (its holder). */
export type Run = { id: string; from: string; to: string; label?: { w: number; h: number }; inside?: Box };

type Way = "right" | "down";
// A side of a box: the way a line leaves by it
type Side = { dx: number; dy: number };
type Port = Point & { side: Side; cost: number };
type Cut = { a: Point; b: Point };

const SIDES: Side[] = [{ dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 }];
// How far a line runs straight out of a card, the room between two beside each other, and a port's from a corner
const STUB = 16;
const APART = 12;
const CORNER = 10;
// The least a line keeps from what it passes
const NEAR = 6;
// What a corner, a crossing, running over another, and leaving by a side the drawing does not run by cost, in pixels of line
const BEND = 60;
const CROSS = 40;
const OVER = 400;
const ASIDE = 90;


/** Each run's route between `boxes`; `solid` are those no line crosses, with `names` (the heads of holders). */
export function squared(runs: Run[], boxes: Map<string, Box>, solid: Box[], names: Box[], way: Way): Map<string, Route> {
  const routes = new Map<string, Route>();
  const walls = [...solid, ...names];
  // Labels seated, which have their own margin
  const words: Box[] = [];
  const cuts: Cut[] = [];
  const ports = new Map<string, Point[]>();
  const keep = (run: Run, points: Point[]) => {
    const label = run.label ? seat(points, run.label, [...walls, ...words], cuts) : middle(points);
    points.slice(1).forEach((b, i) => cuts.push({ a: points[i]!, b }));
    for (const [id, p] of [[run.from, points[0]!], [run.to, points.at(-1)!]] as const) ports.set(id, [...ports.get(id) ?? [], p]);
    if (run.label) words.push({ x: label.x - run.label.w / 2, y: label.y - run.label.h / 2, ...run.label });
    routes.set(run.id, { points, label });
  };
  const free = (id: string, p: Point) => !(ports.get(id) ?? []).some((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < APART);

  // The straight ones first, then the shortest: the rest go round them
  const far = (r: Run) => { const [a, b] = [centre(boxes.get(r.from)!), centre(boxes.get(r.to)!)]; return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); };
  const left: Run[] = [];
  for (const run of [...runs].sort((a, b) => far(a) - far(b))) {
    const points = direct(boxes.get(run.from)!, boxes.get(run.to)!, run);
    if (points && free(run.from, points[0]!) && free(run.to, points[1]!) && !walled(points[0]!, points[1]!, run)
      && !cuts.some((c) => along(points[0]!, points[1]!, c))) keep(run, points);
    else left.push(run);
  }
  for (const run of left) keep(run, search(run) ?? elbow(boxes.get(run.from)!, boxes.get(run.to)!, way));
  return routes;

  function search(run: Run): Point[] | undefined {
    const [from, to] = [boxes.get(run.from)!, boxes.get(run.to)!];
    const leave = open(run.from, from, centre(to));
    const reach = open(run.to, to, centre(from));
    if (!leave.length || !reach.length) return;
    const all = [...walls, ...words, from, to];
    const xs = lines([...all.flatMap((b) => beside(b.x, b.x + b.w)), ...[...leave, ...reach].map((p) => p.x + p.side.dx * STUB)]);
    const ys = lines([...all.flatMap((b) => beside(b.y, b.y + b.h)), ...[...leave, ...reach].map((p) => p.y + p.side.dy * STUB)]);
    const [ix, iy] = [new Map(xs.map((x, i) => [x, i])), new Map(ys.map((y, i) => [y, i]))];
    // A place on the grid and the way it was come to
    const key = (i: number, j: number, d: number) => (i * ys.length + j) * 4 + d;
    const best = new Map<number, number>();
    const came = new Map<number, number>();
    const queue = new Heap();
    const ends = new Map<number, Port>();
    const home = centre(to);
    // What a step from one place to the next costs, looked up once for both ways; Infinity where it may not go
    const steps = new Float64Array(xs.length * ys.length * 2).fill(-1);
    const pace = (i: number, j: number, flat: boolean) => {
      const k = (i * ys.length + j) * 2 + Number(flat);
      if (steps[k]! >= 0) return steps[k]!;
      const [a, b] = [{ x: xs[i]!, y: ys[j]! }, flat ? { x: xs[i + 1]!, y: ys[j]! } : { x: xs[i]!, y: ys[j + 1]! }];
      return steps[k] = blocked(a, b, run) ? Infinity : b.x - a.x + b.y - a.y + toll(a, b);
    };
    const guess = (x: number, y: number) => Math.max(0, Math.abs(x - home.x) - to.w / 2 - STUB) + Math.max(0, Math.abs(y - home.y) - to.h / 2 - STUB);
    const put = (k: number, cost: number, x: number, y: number, by?: number) => {
      if (cost >= (best.get(k) ?? Infinity)) return;
      best.set(k, cost);
      if (by !== undefined) came.set(k, by);
      queue.push(cost + guess(x, y), k);
    };
    const starts = new Map<number, Port>();
    for (const p of leave) {
      const out = { x: p.x + p.side.dx * STUB, y: p.y + p.side.dy * STUB };
      if (blocked(p, out, run)) continue;
      const k = key(ix.get(out.x)!, iy.get(out.y)!, SIDES.indexOf(p.side));
      if (p.cost + toll(p, out) < (best.get(k) ?? Infinity)) starts.set(k, p);
      put(k, p.cost + toll(p, out), out.x, out.y);
    }
    for (const p of reach) {
      const out = { x: p.x + p.side.dx * STUB, y: p.y + p.side.dy * STUB };
      // Come to by the opposite of the way it would be left
      if (!blocked(out, p, run)) ends.set(key(ix.get(out.x)!, iy.get(out.y)!, (SIDES.indexOf(p.side) + 2) % 4), p);
    }
    let found: { cost: number; k: number } | undefined;
    const done = new Set<number>();
    for (let next = queue.pop(); next; next = queue.pop()) {
      if (found && next.cost >= found.cost) break;
      const k = next.of;
      if (done.has(k)) continue;
      done.add(k);
      const cost = best.get(k)!;
      const end = ends.get(k);
      const [d, j, i] = [k % 4, Math.floor(k / 4) % ys.length, Math.floor(k / 4 / ys.length)];
      const at = { x: xs[i]!, y: ys[j]! };
      if (end && cost + end.cost + toll(at, end) < (found?.cost ?? Infinity)) found = { cost: cost + end.cost + toll(at, end), k };
      SIDES.forEach((side, turn) => {
        if (turn === (d + 2) % 4) return;
        const [x, y] = [xs[i + side.dx], ys[j + side.dy]];
        if (x === undefined || y === undefined) return;
        const by = pace(Math.min(i, i + side.dx), Math.min(j, j + side.dy), side.dx !== 0);
        if (by < Infinity) put(key(i + side.dx, j + side.dy, turn), cost + by + (turn === d ? 0 : BEND), x, y, k);
      });
    }
    if (!found) return;
    const points: Point[] = [ends.get(found.k)!];
    let k: number | undefined = found.k;
    for (let last = k; k !== undefined; k = came.get(k)) {
      last = k;
      points.push({ x: xs[Math.floor(k / 4 / ys.length)]!, y: ys[Math.floor(k / 4) % ys.length]! });
      if (!came.has(k)) points.push(starts.get(last)!);
    }
    return corners(points.reverse().map(({ x, y }) => ({ x, y })));
  }

  /** The places on a box a line may leave by: nearest its sides' middles, and by the way the drawing runs. */
  function open(id: string, box: Box, toward: Point): Port[] {
    const c = centre(box);
    return SIDES.flatMap((side) => {
      const flat = side.dx !== 0;
      const ahead = side.dx * (toward.x - c.x) + side.dy * (toward.y - c.y) > 0;
      const aside = (flat === (way === "right") ? 0 : ASIDE) + (ahead ? 0 : ASIDE);
      const half = (flat ? box.h : box.w) / 2 - CORNER;
      // Out from the middle by steps, and beside each line already there
      const taken = (ports.get(id) ?? []).map((q) => flat ? q.y - c.y : q.x - c.x);
      const steps = Array.from({ length: Math.floor(half / APART) + 1 }, (_, i) => i * APART).flatMap((n) => [-n, n]);
      return [...new Set([...steps, ...taken.flatMap((t) => [t - APART, t + APART])])].filter((by) => Math.abs(by) <= half).map((by): Port => ({
        ...(flat ? { x: c.x + side.dx * box.w / 2, y: c.y + by } : { x: c.x + by, y: c.y + side.dy * box.h / 2 }), side, cost: aside + Math.abs(by) * .5,
      })).filter((p) => free(id, p));
    });
  }

  function blocked(a: Point, b: Point, { inside, from, to }: Run): boolean {
    if (inside && [a, b].some((p) => p.x < inside.x + 8 || p.x > inside.x + inside.w - 8 || p.y < inside.y + 8 || p.y > inside.y + inside.h - 8)) return true;
    return walled(a, b, { from, to }) || hits(a, b, boxes.get(from)!) || hits(a, b, boxes.get(to)!);
  }

  /** Whether anything but its own two cards is in the way, or too near to it. */
  function walled(a: Point, b: Point, { from, to }: Pick<Run, "from" | "to">): boolean {
    return words.some((w) => hits(a, b, w)) || walls.some((w) => w !== boxes.get(from) && w !== boxes.get(to) && hits(a, b, { x: w.x - NEAR, y: w.y - NEAR, w: w.w + NEAR * 2, h: w.h + NEAR * 2 }));
  }

  function toll(a: Point, b: Point): number {
    return cuts.reduce((sum, c) => sum + (along(a, b, c) ? OVER : crosses(a, b, c) ? CROSS : 0), 0);
  }
}


/** Straight between two boxes that face each other, as near both middles as it can. */
function direct(from: Box, to: Box, run: Run): Point[] | undefined {
  const [a, b] = [centre(from), centre(to)];
  const shared = (p: number, ph: number, q: number, qh: number) => {
    const [low, high] = [Math.max(p, q) + CORNER, Math.min(p + ph, q + qh) - CORNER];
    return low <= high ? Math.min(high, Math.max(low, ph < qh ? p + ph / 2 : q + qh / 2)) : undefined;
  };
  const y = shared(from.y, from.h, to.y, to.h);
  const flat = b.x > a.x ? to.x - from.x - from.w : from.x - to.x - to.w;
  if (y !== undefined && flat >= Math.max(STUB, run.label ? run.label.w : 0)) return b.x > a.x ? [{ x: from.x + from.w, y }, { x: to.x, y }] : [{ x: from.x, y }, { x: to.x + to.w, y }];
  const x = shared(from.x, from.w, to.x, to.w);
  const tall = b.y > a.y ? to.y - from.y - from.h : from.y - to.y - to.h;
  if (x !== undefined && tall >= Math.max(STUB, run.label ? run.label.h : 0)) return b.y > a.y ? [{ x, y: from.y + from.h }, { x, y: to.y }] : [{ x, y: from.y }, { x, y: to.y + to.h }];
  return undefined;
}


/** Two corners halfway, where nothing better was found (boxes that touch, or lie over each other). */
function elbow(from: Box, to: Box, way: Way): Point[] {
  const [a, b] = [centre(from), centre(to)];
  if (way === "right") {
    const on = b.x >= a.x ? 1 : -1;
    const [p, q] = [{ x: a.x + on * from.w / 2, y: a.y }, { x: b.x - on * to.w / 2, y: b.y }];
    return corners([p, { x: (p.x + q.x) / 2, y: p.y }, { x: (p.x + q.x) / 2, y: q.y }, q]);
  }
  const on = b.y >= a.y ? 1 : -1;
  const [p, q] = [{ x: a.x, y: a.y + on * from.h / 2 }, { x: b.x, y: b.y - on * to.h / 2 }];
  return corners([p, { x: p.x, y: (p.y + q.y) / 2 }, { x: q.x, y: (p.y + q.y) / 2 }, q]);
}


/** Where a label sits on its line: on a stretch with room for it, clear of cards, names and other lines; where there is
 *  none, beside its line, and then over another line, which it covers, before over another's words. */
function seat(points: Point[], { w, h }: { w: number; h: number }, walls: Box[], cuts: Cut[]): Point {
  const parts = points.slice(1).map((b, i) => { const a = points[i]!; const flat = a.y === b.y; return { a, b, flat, spare: Math.abs(b.x - a.x) + Math.abs(b.y - a.y) - (flat ? w : h) }; })
    .sort((p, q) => Number(q.flat && q.spare >= 0) - Number(p.flat && p.spare >= 0) || q.spare - p.spare);
  for (const [off, over] of [[0, false], [1, false], [-1, false], [0, true], [1, true], [-1, true]] as const) for (const { a, b, flat, spare } of parts) for (const t of spare > 0 ? [.5, .35, .65, .2, .8] : [.5]) {
    const at = { x: a.x + (b.x - a.x) * t + (flat ? 0 : off * (w / 2 + 2)), y: a.y + (b.y - a.y) * t + (flat ? off * (h / 2 + 2) : 0) };
    const room = { x: at.x - w / 2, y: at.y - h / 2, w, h };
    if (!walls.some((k) => k.x < room.x + w && room.x < k.x + k.w && k.y < room.y + h && room.y < k.y + k.h) && (over || !cuts.some((c) => hits(c.a, c.b, room)))) return at;
  }
  const { a, b } = parts[0]!;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}


/** Points without those a line passes straight through. */
function corners(points: Point[]): Point[] {
  const apart = points.filter((p, i) => !i || p.x !== points[i - 1]!.x || p.y !== points[i - 1]!.y);
  return apart.filter((p, i) => { const [a, b] = [apart[i - 1], apart[i + 1]]; return !a || !b || !(a.x === p.x && p.x === b.x || a.y === p.y && p.y === b.y); });
}


const centre = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const middle = (points: Point[]): Point => { const i = Math.floor((points.length - 1) / 2); const [a, b] = [points[i]!, points[i + 1] ?? points[i]!]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
/** The places beside a box a line may run at: clear of it, one after another. */
const beside = (low: number, high: number) => [0, 1, 2].flatMap((n) => [low - STUB - n * APART, high + STUB + n * APART]);
const lines = (all: number[]) => [...new Set(all)].sort((a, b) => a - b);
/** Whether a line along an axis runs through a box; along its edge is not through it. */
const hits = (a: Point, b: Point, k: Box) => Math.max(a.x, b.x) > k.x + .5 && Math.min(a.x, b.x) < k.x + k.w - .5 && Math.max(a.y, b.y) > k.y + .5 && Math.min(a.y, b.y) < k.y + k.h - .5;
/** Whether two lines run beside each other, too near to tell apart. */
function along(a: Point, b: Point, c: Cut): boolean {
  const flat = a.y === b.y;
  if (flat !== (c.a.y === c.b.y)) return false;
  const [m, n] = flat ? ["y", "x"] as const : ["x", "y"] as const;
  return Math.abs(a[m] - c.a[m]) < APART - 4 && Math.max(a[n], b[n]) > Math.min(c.a[n], c.b[n]) && Math.min(a[n], b[n]) < Math.max(c.a[n], c.b[n]);
}
function crosses(a: Point, b: Point, c: Cut): boolean {
  const flat = a.y === b.y;
  if (flat === (c.a.y === c.b.y)) return false;
  const [h, v] = flat ? [{ a, b }, c] : [c, { a, b }];
  return v.a.x >= Math.min(h.a.x, h.b.x) && v.a.x < Math.max(h.a.x, h.b.x) && h.a.y >= Math.min(v.a.y, v.b.y) && h.a.y < Math.max(v.a.y, v.b.y);
}


/** The cheapest first. */
class Heap {
  private all: { cost: number; of: number }[] = [];
  push(cost: number, of: number) {
    const all = this.all;
    let i = all.push({ cost, of }) - 1;
    for (let up = (i - 1) >> 1; i && all[up]!.cost > all[i]!.cost; i = up, up = (i - 1) >> 1) [all[up], all[i]] = [all[i]!, all[up]!];
  }
  pop() {
    const all = this.all;
    const top = all[0];
    const last = all.pop();
    if (!top || !all.length) return top;
    all[0] = last!;
    for (let i = 0; ;) {
      const least = [i * 2 + 1, i * 2 + 2].reduce((m, k) => k < all.length && all[k]!.cost < all[m]!.cost ? k : m, i);
      if (least === i) return top;
      [all[least], all[i]] = [all[i]!, all[least]!];
      i = least;
    }
  }
}
