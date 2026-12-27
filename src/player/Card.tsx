/** A node as the stage draws it: a card shaped by its role and tinted by its hue, its icon and label
 *  (its status's icon and kind's word over them), its body's Markdown under the label when it has one; a holder's label
 *  at its top left. A card of a given size (a generated deck's) draws its text smaller,
 *  to fit. The handles its edges meet sit on the sides the layout's direction gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useMemo, type CSSProperties } from "react";
import type { Status } from "@mnd/glyphs";
import { GRID, status_icon, type Shape } from "../glyphs";
import { markdown } from "../markdown";


export type CardNode = Node<{
  label: string; body: string; kind: string; status?: Status; icon: string; shape: Shape; ink?: string; holder: boolean; given: boolean;
  down: boolean; size?: number;
}, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const html = useMemo(() => data.body && markdown(data.body), [data.body]);
  const kinds = ["mm-card", `mm-${data.shape}`, html && "mm-text-card", data.holder && "mm-holder", data.given && "mm-given",
    data.ink && "mm-hued"];
  const style = { ...(data.ink && { "--mm-id": data.ink }), ...(data.size && { fontSize: data.size }) } as CSSProperties;
  return (
    <div className={kinds.filter(Boolean).join(" ")} style={style}>
      <Handle type="target" position={into} isConnectable={false} />
      <div className="mm-head">
        {(data.kind || data.status) && <small className="mm-kind">
          {data.status && <svg className="mm-status" viewBox={`0 0 ${GRID} ${GRID}`} role="img" aria-label={data.status}>
            <title>{data.status}</title><path d={status_icon(data.status)} />
          </svg>}
          {data.kind && <span className="mm-word">{data.kind}</span>}
        </small>}
        <span className="mm-label">
          <svg className="mm-icon" viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden><path d={data.icon} /></svg>
          <span className="mm-name">{data.label}</span>
        </span>
      </div>
      {html && <div className="mm-body" dangerouslySetInnerHTML={{ __html: html }} />}
      <Handle type="source" position={out} isConnectable={false} />
    </div>
  );
}

