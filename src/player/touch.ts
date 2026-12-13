/** Zoom by hand on a React Flow stage: a host spreads the handlers on the element round its
 *  `<ReactFlow>`, inside its provider. */
import { useReactFlow } from "@xyflow/react";
import { useRef, type MouseEvent, type PointerEvent } from "react";


// The most a reader's pinch zooms in, and how soon a second tap makes a double tap, in ms
const TOUCH_ZOOM = 4;
const TAP = 300;


/** Zoom by hand: two fingers pinch the drawing about their middle, a double tap or a double click
 *  zooms in there (React Flow takes no touch while the pane does not pan, and panning would fight
 *  the player's swipe); the next step frames it again. A second tap or click on an element `taken`
 *  (a selector: a host's own targets) is left to it. */
export function useTouch(taken?: string) {
  const { getViewport, setViewport } = useReactFlow();
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ span: number; from: ReturnType<typeof getViewport> }>();
  const tapped = useRef(0);
  // This touch: where it began, and whether it grew into a pinch; when the last one ended
  const began = useRef<{ x: number; y: number; many: boolean }>();
  const touched = useRef(-Infinity);

  const own = (e: { target: EventTarget }) => !!taken && !!(e.target as Element).closest(taken);

  // A point in the stage's own coordinates
  const at = (e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  // Zoom to `zoom` keeping the stage point `mid` where it is, from the viewport `from`
  const zoomAbout = (mid: { x: number; y: number }, zoom: number, from = getViewport(), ms = 0) => {
    const k = Math.min(TOUCH_ZOOM, Math.max(0.1, zoom)) / from.zoom;
    setViewport({ x: mid.x - (mid.x - from.x) * k, y: mid.y - (mid.y - from.y) * k, zoom: from.zoom * k }, { duration: ms });
  };
  const two = () => [...fingers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
  const span = () => { const [a, b] = two(); return Math.hypot(a.x - b.x, a.y - b.y); };

  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      fingers.current.set(e.pointerId, at(e));
      if (fingers.current.size === 1) began.current = { ...at(e), many: false };
      if (fingers.current.size === 2) {
        pinch.current = { span: span(), from: getViewport() };
        if (began.current) began.current.many = true;
      }
    },
    onPointerMove: (e: PointerEvent) => {
      if (!fingers.current.has(e.pointerId)) return;
      fingers.current.set(e.pointerId, at(e));
      const p = pinch.current;
      if (!p || fingers.current.size !== 2) return;
      const [a, b] = two();
      zoomAbout({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, p.from.zoom * span() / p.span, p.from);
    },
    onPointerUp: (e: PointerEvent) => {
      if (!fingers.current.delete(e.pointerId)) return;
      if (fingers.current.size < 2) pinch.current = undefined;
      if (fingers.current.size) return;
      touched.current = e.timeStamp;
      // A tap is one finger that barely moved; a second soon after the first doubles the zoom there
      const p = at(e);
      const b = began.current;
      if (!b || b.many || own(e) || Math.hypot(p.x - b.x, p.y - b.y) > 10) return;
      if (e.timeStamp - tapped.current < TAP) {
        tapped.current = 0;
        zoomAbout(p, getViewport().zoom * 2, undefined, 300);
      } else tapped.current = e.timeStamp;
    },
    onPointerCancel: (e: PointerEvent) => {
      fingers.current.delete(e.pointerId);
      pinch.current = undefined;
    },
    // A mouse's double click; a browser's after a double tap is already done
    onDoubleClick: (e: MouseEvent<HTMLDivElement>) => {
      if (own(e) || e.timeStamp - touched.current < 600) return;
      const box = e.currentTarget.getBoundingClientRect();
      zoomAbout({ x: e.clientX - box.left, y: e.clientY - box.top }, getViewport().zoom * 2, undefined, 300);
    },
  };
}
