/** The deck's title in the bar, edited in place: Enter or leaving it keeps the new one, Esc (or
 *  nothing typed) the old. Its keys are its own, not the player's. */
import type { KeyboardEvent } from "react";


export type TitleProps = {
  title: string;
  onTitle: (title: string) => void;
  /** Called when the reader is done, for the player to take its keys back. */
  onDone: () => void;
};


export function Title({ title, onTitle, onDone }: TitleProps) {
  const press = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.nativeEvent.isComposing || !/^(Enter|Escape)$/.test(e.key)) return;
    e.preventDefault();
    if (e.key === "Escape") e.currentTarget.value = title;
    onDone();
  };
  const left = (el: HTMLInputElement) => {
    const typed = el.value.trim();
    el.value = typed || title;
    if (typed && typed !== title) onTitle(typed);
  };
  return (
    <label className="mm-deck-title mm-title-edit" title="Rename this deck">
      <input key={title} defaultValue={title} size={Math.max(6, title.length)} aria-label="Deck title" spellCheck={false}
        onKeyDown={press} onBlur={(e) => left(e.currentTarget)} />
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><path d="M10.5 2.5l3 3-8 8H2.5v-3zM8.5 4.5l3 3" /></svg>
    </label>
  );
}
