/** A deck's legend: what its colours mean, a swatch and a name a row (docs/format.md, `legend`). */
import type { Row } from "../deck";
import { ink } from "../glyphs";


export function Legend({ rows }: { rows: Row[] }) {
  return (
    <ul className="mm-legend">
      {rows.map((r, i) => <li key={i}><span className="mm-swatch" style={{ background: ink(r) }} aria-hidden />{r.name}</li>)}
    </ul>
  );
}
