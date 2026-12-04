/** A node as the stage draws it: its label in a card shaped by its kind, with the handles its edges
 *  meet, on the sides the layout's direction gives. */
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type { Kind } from "../deck";


export type CardNode = Node<{ label: string; kind: Kind; down: boolean }, "card">;


export function Card({ data }: NodeProps<CardNode>) {
  const [into, out] = data.down ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  return (
    <div className={`mm-card mm-${data.kind}`}>
      <Handle type="target" position={into} isConnectable={false} />
      {data.label}
      <Handle type="source" position={out} isConnectable={false} />
    </div>
  );
}
