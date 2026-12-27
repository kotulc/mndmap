/** The app's tools, in the player's bar: open a deck from a file, and save the one shown as its
 *  text file. */
import { useRef } from "react";
import type { Source } from "../source";


// The tools' icons, 16 by 16
export const ICONS = {
  edit: "M10.5 2.5l3 3-8 8H2.5v-3zM8.5 4.5l3 3",
  open: "M2 13V3h4l1.5 2H14v8zM8 11.5v-4M6 9l2-2 2 2",
  save: "M8 2v8M5 7.5L8 10.5l3-3M2 11v3h12v-3",
};


export function Open({ onOpen }: { onOpen: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return <>
    <button type="button" title="Open a deck (.md or .deck.yaml)" onClick={() => input.current!.click()}>
      <Icon d={ICONS.open} />Open
    </button>
    <input ref={input} type="file" hidden accept=".md,.markdown,.yaml,.yml" aria-label="Deck file" onChange={(e) => {
      const file = e.currentTarget.files?.[0];
      e.currentTarget.value = "";
      if (file) onOpen(file);
    }} />
  </>;
}


/** Saves a deck as its text file. */
export function save(source: Source): void {
  const url = URL.createObjectURL(new Blob([source.text], { type: "text/plain" }));
  Object.assign(document.createElement("a"), { href: url, download: source.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}


export function Save({ source }: { source: Source }) {
  return (
    <button type="button" title={`Save this deck as ${source.name}`} onClick={() => save(source)}>
      <Icon d={ICONS.save} />Save
    </button>
  );
}


function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d={d} /></svg>;
}
