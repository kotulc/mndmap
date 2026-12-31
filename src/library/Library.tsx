/** **The library**: where MndMap and MndFlow both open. The sites are at the left, the one holding the app first, and what
 *  the site picked has is a grid of pictures and blocks by kind, each opening one thing. It draws what it is given: what a thing is, and where
 *  its picture comes from, is the app's to say. */
import type { CSSProperties, ReactNode } from "react";

/** One thing to open. `art` is its picture as SVG or HTML of our own making; undefined while it is drawn, "" for none. */
export type Item = { id: string; title: string; text?: string; meta?: string; art?: string; mark?: string; color?: string };
/** Things of one kind. Those with a `mark`, an icon as SVG in their `color`, are blocks,
 *  with a picture over them where they have `art`. */
export type Group = { title: string; items: readonly Item[] };
export type Shelf = { id: string; title: string; text?: string; url?: string; icon?: string };

/** A step on the way to where the reader is; the last has no `go`. */
export type Way = { label: string; go?: () => void };

export type LibraryProps = {
  /** The way here, above what is shown, as over a page. */
  trail?: readonly Way[];
  shelves: readonly Shelf[];
  /** The id of the site holding the app, which stands apart from the rest. */
  own?: string;
  /** The id of the one picked. */
  at: string;
  /** What is on the one picked; undefined while it is read. */
  items?: readonly Item[];
  /** More on it, of other kinds, each under its own title; `title` is then what the first are under. */
  title?: string;
  groups?: readonly Group[];
  /** What a thing here is called, one and many. */
  unit: readonly [string, string];
  onShelf: (id: string) => void;
  onOpen: (id: string) => void;
  /** Under the things: what else there is to do. */
  children?: ReactNode;
};

export function Library({ trail, shelves, own, at, items, title, groups = [], unit, onShelf, onOpen, children }: LibraryProps) {
  const here = shelves.find((s) => s.id === at) ?? shelves[0];
  const many = (n: number) => `${n} ${unit[n === 1 ? 0 : 1]}`;
  // How much there is of each kind; the first is told when there is nothing too
  const more = groups.filter((g) => g.items.length).map(({ title: t, items: { length: n } }) => `${n} ${(n === 1 ? t.replace(/s$/, "") : t).toLowerCase()}`);
  const row = (s: Shelf) => <li key={s.id}><button type="button" aria-current={s === here ? "true" : undefined} onClick={() => onShelf(s.id)}>
    <span>{s.title}</span></button></li>;
  const linked = shelves.filter((s) => s.id !== own);
  return (
    <div className="mnd-library">
      <nav aria-label="Sites">
        {own && shelves.some((s) => s.id === own) && <><h3>This site</h3><ul>{shelves.filter((s) => s.id === own).map(row)}</ul></>}
        {linked.length > 0 && <>{own && <h3>Linked sites</h3>}<ul>{linked.map(row)}</ul></>}
      </nav>
      <main>
        {trail && <nav className="mnd-crumbs" aria-label="Where you are"><ol>{trail.map(({ label, go }, i) => <li key={i}>{go ? <button type="button" onClick={go}>{label}</button> : <span aria-current="location">{label}</span>}</li>)}</ol></nav>}
        {here && <header>
          <h1>{here.title}</h1>
          {here.text && <p>{here.text}</p>}
          <p className="mnd-library-about">{items && [...(items.length || !more.length ? [many(items.length)] : []), ...more].map((said) => <span key={said}>{said}</span>)}{here.url && here.id !== own && <a href={here.url} target="_top">Go to the {here.title} site</a>}</p>
        </header>}
        {!items ? <p role="status">Looking for {unit[1]}</p> : items.length > 0 && <Items items={items} {...(title && { title })} onOpen={onOpen} />}
        {groups.map((g) => g.items.length > 0 && <Items key={g.title} {...g} onOpen={onOpen} />)}
        {children}
      </main>
    </div>
  );
}

function Items({ title, items, onOpen }: { title?: string; items: readonly Item[]; onOpen: (id: string) => void }) {
  const marked = items.some((i) => i.mark), seen = items.some((i) => i.mark && i.art !== undefined);
  return <section aria-label={title}>
    {title && <h2>{title}</h2>}
    <ul className={`mnd-library-items${marked ? " marked" : ""}${seen ? " seen" : ""}`}>{items.map((i) => (
      <li key={i.id}><button type="button" style={i.color ? { "--own": i.color } as CSSProperties : undefined} onClick={() => onOpen(i.id)}>
        {i.mark && <span className="mnd-library-mark" aria-hidden dangerouslySetInnerHTML={{ __html: i.mark }} />}
        {(!i.mark || seen) && <span className="mnd-library-art" aria-busy={i.art === undefined || undefined} aria-hidden dangerouslySetInnerHTML={{ __html: i.art ?? "" }} />}
        <b>{i.title}</b>{i.text && <span className="mnd-library-text">{i.text}</span>}{i.meta && <small>{i.meta}</small>}
      </button></li>))}</ul>
  </section>;
}
