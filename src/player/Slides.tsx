/** The stage of the open slide and, while the deck moves between two, the one it leaves: the old
 *  slide goes out as the new one comes in, by the new one's `transition`. Between two drawings a
 *  `morph` keeps the one stage, its shared items gliding (`Stage`); to or from anything else it
 *  crosses as a `fade`. */
import { ReactFlowProvider } from "@xyflow/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { glide as carry, stood } from "../cards/glide";
import type { Tree } from "../cards/tree";
import type { Sketch, Slide } from "../deck";
import type { Frame } from "../frame";
import { markdown } from "../markdown";
import { Cards } from "./Cards";
import { Cover } from "./Cover";
import { Figure } from "./Figure";
import { Plot } from "./Plot";
import { Stage } from "./Stage";


/** What one slide's stage shows: the slide at a frame, on a slide of cards its tree and the card open,
 *  and on the deck's cover its picture ("" for none). */
export type Scene = { slide: Slide; frame: Frame; of?: Tree; open: string; cover?: string };

export type SlidesProps = {
  scene: Scene;
  /** The open slide's index: which way the deck moves. */
  index: number;
  drawing: Sketch;
  still: boolean;
  near?: string;
  onNear: (id?: string) => void;
  onOpen: (id: string) => void;
  onOut: () => void;
  onPick: (id?: string) => void;
};

// How long the slide left stays, in milliseconds: the longest leaving animation (player.css)
const LEAVE = 650;


export function Slides({ scene, index, still, ...rest }: SlidesProps) {
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState({ index, key: 0, enter: "none" });
  const [gone, setGone] = useState<{ key: number; scene: Scene }>();

  // The scene last drawn, to leave by once the slide changes
  const last = useRef(scene);
  useEffect(() => { last.current = scene; });
  // Cards a `morph` keeps between two slides move from where they stood on the one left
  const carried = useRef<ReturnType<typeof stood>>();
  useEffect(() => {
    if (live.enter === "cards" && carried.current && host.current) carry(host.current.lastElementChild!, carried.current);
    carried.current = undefined;
  }, [live]);
  const [way, setWay] = useState(1);
  if (index !== live.index) {
    const { transition } = scene.slide;
    const glide = transition === "morph" && drawn(scene) && drawn(last.current);
    const kept = transition === "morph" && scene.of && scene.slide.nodes.some((n) => last.current.slide.nodes.some((m) => m.id === n.id));
    const enter = kept ? "cards" : glide || transition !== "morph" ? transition : "fade";
    if (kept && !still && host.current) carried.current = stood(host.current);
    setWay(index < live.index ? -1 : 1);
    setGone(glide || still || enter === "none" ? undefined : { key: live.key, scene: last.current });
    setLive({ index, key: glide ? live.key : live.key + 1, enter });
  }
  useEffect(() => {
    if (!gone) return;
    const timer = setTimeout(() => setGone(undefined), LEAVE);
    return () => clearTimeout(timer);
  }, [gone]);

  // A stage mounted beside another takes its size, so it opens already laid out and framed
  const size = { width: host.current?.clientWidth, height: host.current?.clientHeight };
  const layers = [...(gone ? [{ ...gone, look: `mm-gone mm-leave-${live.enter}`, left: true }] : []),
    { key: live.key, scene, look: `mm-enter-${live.enter}`, left: false }];
  return (
    <div className="mm-slides" ref={host} style={{ "--mm-way": way } as CSSProperties}>
      {layers.map(({ key, scene, look, left }) => (
        <div key={key} className={`mm-layer ${look}`} aria-hidden={left || undefined}>
          <Layer {...rest} scene={scene} still={still} size={size} near={left ? undefined : rest.near} />
        </div>
      ))}
    </div>
  );
}


type LayerProps = Omit<SlidesProps, "index"> & { size: { width?: number; height?: number } };

/** One slide's stage: the deck's cover, its plot, its figure, its cards, its drawing, else its body. */
function Layer({ scene: { slide, frame, of, open, cover }, drawing, still, size, near, onNear, onOpen, onOut, onPick }: LayerProps) {
  const body = useMemo(() => slide.nodes.length ? "" : markdown(slide.body), [slide]);
  if (cover !== undefined) return <Cover slide={slide} picture={cover} />;
  if (slide.plot) return <Plot slide={slide} frame={frame} />;
  if (slide.figure) return <Figure slide={slide} frame={frame} />;
  if (of) return <Cards slide={slide} of={of} frame={frame} still={still} open={open} onOpen={onOpen} onOut={onOut} onPick={onPick} />;
  if (body) return <div className="mm-slide-body" dangerouslySetInnerHTML={{ __html: body }} />;
  if (!slide.nodes.length) return null;
  return (
    <div className="mm-flow">
      <ReactFlowProvider initialWidth={size.width} initialHeight={size.height}>
        <Stage slide={slide} drawing={drawing} frame={frame} still={still} near={near} onNear={onNear} />
      </ReactFlowProvider>
    </div>
  );
}


/** Whether a scene is a drawing on the stage: not cards, a plot, a figure or a body alone. */
function drawn({ slide, of }: Scene): boolean {
  return !of && !slide.plot && !slide.figure && slide.nodes.length > 0;
}
