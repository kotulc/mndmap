/** A deck's legend: what its colours and statuses mean, a swatch (or a status's icon) and a name a
 *  row (docs/configure/format.md, `legend`). */
import type { Row } from "../deck";
import { GRID, ink, status_icon } from "../glyphs";


export function Legend({ rows }: { rows: Row[] }) {
  return (
    <ul className="mm-legend">
      {rows.map((r, i) => <li key={i}>
        {r.status
          ? <svg className="mm-status" viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden><path d={status_icon(r.status)} /></svg>
          : <span className="mm-swatch" style={{ background: ink(r) }} aria-hidden />}
        {r.name}
      </li>)}
    </ul>
  );
}
