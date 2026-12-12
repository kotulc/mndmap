/** A node as the stage draws it: a card shaped by its role and tinted by its hue, its icon and label
 *  (its kind's word over them), its body's Markdown under the label when it has one; a holder's label
 *  at its top left. A card of a given size (a generated deck's) draws its text smaller,
 *  to fit. The handles its edges meet sit on the sides the layout's direction gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useMemo, type CSSProperties } from "react";
import type { Tile, Well } from "../deck";
import { dashes, GRID, icon, tint, type Shape } from "../glyphs";
import { markdown } from "../markdown";


export type CardNode = Node<{
  label: string; body: string; kind: string; icon: string; shape: Shape; hue?: number; holder: boolean; given: boolean;
  down: boolean; size?: number; well?: Well;
}, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const html = useMemo(() => data.body && markdown(data.body), [data.body]);
  const kinds = ["mm-card", `mm-${data.shape}`, html && "mm-text-card", data.holder && "mm-holder", data.given && "mm-given",
    data.hue !== undefined && "mm-hued"];
  const style = { ...(data.hue !== undefined && { "--mm-hue": data.hue }), ...(data.size && { fontSize: data.size }) } as CSSProperties;
  return (
    <div className={[...kinds, data.well && "mm-welled"].filter(Boolean).join(" ")} style={style}>
      <Handle type="target" position={into} isConnectable={false} />
      <div className="mm-head">
        {data.kind && <small className="mm-kind">{data.kind}</small>}
        <span className="mm-label">
          <svg className="mm-icon" viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden><path d={data.icon} /></svg>
          <span className="mm-name">{data.label}</span>
        </span>
      </div>
      {html && <div className="mm-body" dangerouslySetInnerHTML={{ __html: html }} />}
      {data.well && <div className="mm-well" style={{ top: data.well.top }}>{data.well.tiles.map((t) => <Cell key={t.id} tile={t} />)}</div>}
      <Handle type="source" position={out} isConnectable={false} />
    </div>
  );
}


/** A tile of a node's well: placed by its shares, tinted by its hue (lighter by its grade), its icon
 *  (or a relation's stroke) and label; a "+N more" tile only its words. */
function Cell({ tile: t }: { tile: Tile }) {
  const at: CSSProperties = { left: `${t.x * 100}%`, top: `${t.y * 100}%`, width: `${t.w * 100}%`, height: `${t.h * 100}%`,
    ...(t.size && { fontSize: t.size }),
    ...(t.hue !== undefined && { "--mm-hue": t.hue, "--mm-grade": `${(t.grade ?? 0) * 6}%` }) } as CSSProperties;
  if (t.more) return <div className="mm-tile-cell mm-more" style={at}>{t.label}</div>;
  const swatch = t.swatch && <svg className="mm-swatch" viewBox="0 0 20 6" aria-hidden>
    <line x1="1" y1="3" x2="19" y2="3" strokeDasharray={dashes(t.swatch.dash)}
      style={t.swatch.hue !== undefined ? { stroke: tint(t.swatch.hue).stroke } : undefined} /></svg>;
  return (
    <div className={`mm-tile-cell${t.hue !== undefined ? " mm-hued" : ""}`} style={at}>
      {swatch ?? <svg className="mm-icon" viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden><path d={icon(t)} /></svg>}
      <span>{t.label}</span>
    </div>
  );
}
