/** A node as the stage draws it: a card shaped by its role and tinted by its hue, its label over
 *  its status and kind, its icon at the right, its body's Markdown under them when it has one; a holder's label
 *  at its top left. A card of a given size (a generated deck's) draws its text smaller,
 *  to fit. The handles its edges meet sit on the sides the layout's direction gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useMemo, type CSSProperties } from "react";
import type { Status } from "@mnd/glyphs";
import { drawn, GRID, status_icon, type Shape } from "../glyphs";
import { markdown } from "../markdown";


export type CardNode = Node<{
  label: string; body: string; kind: string; status?: Status; icon: string; shape: Shape; ink?: string; holder: boolean; given: boolean; end?: boolean; holds?: { name: string; ink?: string }[]; deck?: boolean;
  down: boolean; size?: number;
}, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const html = useMemo(() => data.body && markdown(data.body), [data.body]);
  const kinds = ["mm-card", `mm-${data.shape}`, html && "mm-text-card", data.holder && "mm-holder", data.given && "mm-given", data.end && "mm-end", data.holds && "mm-deep", data.deck && "mm-deck",
    data.ink && "mm-hued"];
  const style = { ...(data.ink && { "--mm-id": data.ink }), ...(data.size && { fontSize: data.size }) } as CSSProperties;
  return (
    <div className={kinds.filter(Boolean).join(" ")} style={style}>
      <Handle type="target" position={into} isConnectable={false} />
      <div className="mm-head">
        <span className="mm-names">
          <span className="mm-label"><span className="mm-name">{data.label}</span></span>
          {(data.kind || data.status) && <small className="mm-kind">
            {data.status && <svg className="mm-status" viewBox={`0 0 ${GRID} ${GRID}`} role="img" aria-label={data.status}>
              <title>{data.status}</title><path d={status_icon(data.status)} />
            </svg>}
            {data.kind && <span className="mm-word">{data.kind}</span>}
          </small>}
        </span>
        <svg className="mm-icon" viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden dangerouslySetInnerHTML={{ __html: drawn(data.icon) }} />
      </div>
      {html && <div className="mm-body" dangerouslySetInnerHTML={{ __html: html }} />}
      {data.holds && <ul className="mm-holds">{data.holds.map((k) => <li key={k.name} style={k.ink ? { "--mm-id": k.ink } as CSSProperties : undefined}>{k.name}</li>)}</ul>}
      <Handle type="source" position={out} isConnectable={false} />
    </div>
  );
}

