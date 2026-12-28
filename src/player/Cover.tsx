/** A deck's cover on the stage: its title, line and body beside its picture; over one another where the
 *  stage is narrow. */
import type { Slide } from "../deck";
import { markdown } from "../markdown";


export function Cover({ slide, picture }: { slide: Slide; picture: string }) {
  return (
    <div className={picture ? "mm-cover" : "mm-cover mm-cover-words"}>
      <div className="mm-cover-said">
        <h2>{slide.title}</h2>
        {slide.text && <p className="mm-cover-line">{slide.text}</p>}
        {slide.body && <div className="mm-cover-body" dangerouslySetInnerHTML={{ __html: markdown(slide.body) }} />}
      </div>
      {picture && <div className="mm-cover-art" aria-hidden dangerouslySetInnerHTML={{ __html: picture }} />}
    </div>
  );
}
