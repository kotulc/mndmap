/** A node as the stage draws it: its label in a card shaped by its kind, its body's Markdown under
 *  the label when it has one, with the handles its edges meet, on the sides the layout's direction
 *  gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { useMemo } from "react";
import type { Kind } from "../deck";
import { markdown } from "../markdown";


export type CardNode = Node<{ label: string; body: string; kind: Kind; down: boolean }, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const html = useMemo(() => data.body && markdown(data.body), [data.body]);
  return (
    <div className={`mm-card mm-${data.kind}${html ? " mm-text-card" : ""}`}>
      <Handle type="target" position={into} isConnectable={false} />
      {html ? <><b className="mm-label">{data.label}</b><div className="mm-body" dangerouslySetInnerHTML={{ __html: html }} /></> : data.label}
      <Handle type="source" position={out} isConnectable={false} />
    </div>
  );
}
