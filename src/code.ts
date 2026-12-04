/** Code highlighted at build, as the site highlights its pages': every colour is a CSS variable
 *  (`--shiki-token-keyword`), so a host that highlights with Shiki colours both alike. */

import { createCssVariablesTheme, createHighlighter } from "shiki";


/** The languages highlighted; code in any other is set plain. */
const LANGS = ["bash", "css", "diff", "html", "ini", "javascript", "json", "jsx", "markdown", "mdx", "python",
  "toml", "tsx", "typescript", "xml", "yaml"];

const theme = createCssVariablesTheme({ name: "site", variablePrefix: "--shiki-", fontStyle: false });
const shiki = await createHighlighter({ themes: [theme], langs: LANGS });


/** A code block as HTML, its colours and ground left to the styles around it. */
export function highlight(source: string, lang: string): string {
  const known = shiki.getLoadedLanguages().includes(lang) ? lang : "text";
  return shiki.codeToHtml(source, { lang: known, theme: "site" }).replace(/^<pre[^>]*>/, "<pre>");
}
