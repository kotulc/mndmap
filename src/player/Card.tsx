/** A node as the stage draws it: a card shaped by its role and tinted by its hue, its icon and label
 *  (its kind's word over them), its body's Markdown under the label when it has one; a holder's label
 *  at its top left. A card of a given size (a generated deck's) draws its text smaller,
 *  to fit. The handles its edges meet sit on the sides the layout's direction gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useMemo, type CSSProperties } from "react";
import { GRID, type Shape } from "../glyphs";
import { markdown } from "../markdown";


export type CardNode = Node<{
  label: string; body: string; kind: string; icon: string; shape: Shape; hue?: number; holder: boolean; given: boolean;
  down: boolean; size?: number;
}, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const html = useMemo(() => data.body && markdown(data.body), [data.body]);
  const kinds = ["mm-card", `mm-${data.shape}`, html && "mm-text-card", data.holder && "mm-holder", data.given && "mm-given",
    data.hue !== undefined && "mm-hued"];
  const style = { ...(data.hue !== undefined && { "--mm-hue": data.hue }), ...(data.size && { fontSize: data.size }) } as CSSProperties;
  return (
    <div className={kinds.filter(Boolean).join(" ")} style={style}>
      <Handle type="target" position={into} isConnectable={false} />
      <div className="mm-head">
        {data.kind && <small className="mm-kind">{data.kind}</small>}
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

