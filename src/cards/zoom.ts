/** The zoom between two scenes, after mndsite's cards view: a window grows from where a card is drawn
 *  in the outer scene to the whole stage. Each scene moves as one rigid picture: the outer one zooms
 *  about the card, the inner one is seen through the window, and one fades into the other. Going out is
 *  the same, reversed. */
import type { Box } from "../layout";


// How many keyframes a zoom is sampled into
const STEPS = 40;


/** Zoom from `outer` into `inner`, whose card is `spot` in it (or back `out`), both at `stage`;
 *  resolves on landing. */
export function zoom(outer: HTMLElement, inner: HTMLElement, spot: { el: HTMLElement; box: Box }, stage: Box, ms: number, out: boolean) {
  const body = inner.querySelector<HTMLElement>(".mm-scene-body")!;
  const start = { ...spot.box, x: stage.x + spot.box.x, y: stage.y + spot.box.y };
  const name = inner.querySelector<HTMLElement>(".mm-scene-head .mm-card-name")!;
  const was = spot.el.querySelector<HTMLElement>(".mm-card-title") ?? spot.el;
  const big = parseFloat(getComputedStyle(was).fontSize) / parseFloat(getComputedStyle(name).fontSize);

  // From where the outer scene's name starts in its card, so the two names are one
  const text = document.createRange();
  text.selectNodeContents(was);
  const [from, held, to] = [text.getBoundingClientRect(), spot.el.getBoundingClientRect(),
    name.querySelector(".mm-card-title")!.getBoundingClientRect()];
  const top = inner.getBoundingClientRect();
  const dx = from.x - held.x - 1 - (to.x - top.x - 1) * big;
  const dy = from.y - held.y - 1 - (to.y - top.y - 1) * big;

  // The card as the outer scene drew it, laid over the window without its name (the window has it)
  const ghost = spot.el.cloneNode(true) as HTMLElement;
  ghost.classList.add("mm-ghost");
  Object.assign(ghost.style, { left: "-1px", top: "-1px", width: `${start.w}px`, height: `${start.h}px` });
  body.after(ghost);

  const size = [start.w + start.h, stage.w + stage.h] as const;
  const at = (i: number): Box => {
    // Even in ratio, so it zooms at one speed; every edge follows the same fraction
    const t = (1 - Math.cos(Math.PI * i / STEPS)) / 2;
    const f = size[1] - size[0] < 1 ? t : (size[0] * (size[1] / size[0]) ** t - size[0]) / (size[1] - size[0]);
    const mid = (a: number, b: number) => a + (b - a) * f;
    return { x: mid(start.x, stage.x), y: mid(start.y, stage.y), w: mid(start.w, stage.w), h: mid(start.h, stage.h) };
  };
  const frames = (make: (b: Box) => Keyframe) => Array.from({ length: STEPS + 1 }, (_, i) => make(at(i)));

  // The outer card stays in the window's centre, within it (which covers it); the inner scene fills
  // it, its sides cropped evenly
  const cover = (b: Box) => Math.max(b.w / stage.w, b.h / stage.h);
  const inset = (b: Box) => {
    const k = Math.min(b.w / start.w, b.h / start.h);
    return { k, x: (b.w - start.w * k) / 2, y: (b.h - start.h * k) / 2 };
  };
  const timing: KeyframeAnimationOptions = { duration: ms, easing: "linear", direction: out ? "reverse" : "normal", fill: "both" };
  const late = [{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1, offset: .8 }, { opacity: 1 }];
  const extras = [...inner.querySelectorAll<HTMLElement>(".mm-scene-told, .mm-out")];

  const moves = [
    inner.animate(frames((b) => ({ left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` })), timing),
    body.animate(frames((b) => ({ transform: `translateX(${(b.w - stage.w * cover(b)) / 2}px) scale(${cover(b)})` })), timing),
    body.animate([{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .52 }, { opacity: 1 }], timing),
    outer.animate(frames((b) => {
      const { k, x, y } = inset(b);
      return { transform: `translate(${b.x + x - stage.x - spot.box.x * k}px,${b.y + y - stage.y - spot.box.y * k}px) scale(${k})` };
    }), timing),
    outer.animate([{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0, offset: .85 }, { opacity: 0 }], timing),
    name.animate([{ transform: `translate(${dx}px,${dy}px) scale(${big})` }, { transform: "none" }], timing),
    ghost.animate(frames((b) => {
      const { k, x, y } = inset(b);
      return { transform: `translate(${x}px,${y}px) scale(${k})` };
    }), timing),
    ghost.animate([{ opacity: 1 }, { opacity: 0, offset: .28 }, { opacity: 0 }], timing),
    ...extras.map((e) => e.animate(late, timing)),
  ];
  return Promise.all(moves.map((m) => m.finished)).catch(() => undefined).then(() => {
    ghost.remove();
    moves.forEach((m) => m.cancel());
  });
}
