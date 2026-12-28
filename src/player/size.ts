/** An element's size, kept as it changes. */
import { useLayoutEffect, useRef, useState, type RefObject } from "react";


export function useSize<T extends HTMLElement>(): [RefObject<T>, { w: number; h: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!;
    const style = getComputedStyle(el);
    const read = () => setSize((s) => {
      const w = Math.max(0, el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
      const h = Math.max(0, el.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
      return s.w === w && s.h === h ? s : { w, h };
    });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, size];
}
