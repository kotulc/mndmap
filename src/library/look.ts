/** **The look of the page an app sits in**: its theme, and whatever of the suite's tokens (`mndmap/theme.css`) that page has set
 *  for itself, so that going from the page into the app changes no color and no corner. */

const THEMES = ["light", "dark", "modern", "neo"];
/** What a site may set (mndsite `scripts/theme.js`); everything else follows from these. */
const TOKENS = ["ground", "surface", "ink", "dim", "faint", "accent", "accent-strong", "radius-sm", "radius", "radius-lg", ...Array.from({ length: 8 }, (_, i) => `id-${i + 1}`)].map((name) => `--mnd-${name}`);

/** Wear a theme by its name, as the page holding the app has it. Anything else said is ignored. */
export function wear(theme: unknown): void {
  if (typeof theme !== "string" || !THEMES.includes(theme)) return;
  const mine = document.documentElement;
  mine.dataset["theme"] = theme;
  if (parent === window) return;
  const match = () => {
    try {
      const page = parent.document.documentElement;
      if (page.dataset["theme"] !== theme) return;
      const said = parent.getComputedStyle(page);
      for (const name of TOKENS) { const value = said.getPropertyValue(name).trim(); if (value) mine.style.setProperty(name, value); else mine.style.removeProperty(name); }
    } catch { /* another site's page: the suite's own look */ }
  };
  match();
  // The page tells of a change as it makes it
  requestAnimationFrame(match);
}
