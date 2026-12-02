/** The deck page's styles: the stage, the scenes drawn on it (a card's tiles, boxes and
 *  chips), and the narration panel. Colours are the theme's (`render/theme.ts`). */

export const DECK_CSS = `
html.mm-deck-page main{max-width:none;padding:0}
.mm-deck{display:grid;grid-template-columns:minmax(0,1fr) 400px;height:calc(100vh - 53px)}
html.mm-embedded .mm-deck{height:100vh}
@media (max-width:980px){.mm-deck{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,66%) minmax(0,34%)}}
.mm-viewport{position:relative;padding-top:16px;overflow:hidden;cursor:zoom-out;background:var(--mm-ground);touch-action:pan-y}
.mm-world{position:absolute;inset:0}
.mm-scene{contain:strict;position:absolute;box-sizing:border-box;overflow:hidden;transform-origin:0 0;border:1px solid var(--mm-line);
border-top-color:var(--mm-id);border-radius:6px;background:var(--mm-ground);cursor:zoom-out}
.mm-scene.mm-focus{border-color:var(--mm-accent)}
.mm-scene-body{position:absolute;left:0;top:0;transform-origin:0 0}
.mm-scene-head .mm-name{transform-origin:0 0}
.mm-scene-head{position:absolute;left:0;top:0;box-sizing:border-box;padding:0 160px 0 0;pointer-events:none}
.mm-name{display:flex;align-items:baseline;gap:.5em;padding:12px 14px 4px;min-width:0;font-size:15px;line-height:1.25}
.mm-title{min-width:0;overflow-wrap:normal;word-break:normal;hyphens:none;font-weight:700;color:var(--mm-ink)}
.mm-count{flex:none;font-size:11px;color:var(--mm-dim)}
.mm-face{padding:0 14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--mm-dim)}
.mm-group,.mm-cell{position:absolute;box-sizing:border-box;overflow:hidden;border-radius:5px;border:1px solid var(--mm-line);cursor:pointer}
.mm-group{border-top:2px solid var(--mm-id)}
.mm-group>.mm-name{padding-top:9px}.mm-group>.mm-name .mm-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mm-cell{contain:strict;display:flex;flex-direction:column;border-left:3px solid var(--mm-id);background:var(--mm-fill)}
.mm-cell>.mm-name,.mm-cell>.mm-chips{flex:none}
.mm-small>.mm-name{padding:7px 9px 3px}
.mm-break>.mm-name .mm-title{overflow-wrap:anywhere}
.mm-said{flex:0 1 auto;min-height:0;overflow:hidden;padding:0 14px;font-size:12.5px;line-height:1.55}
.mm-small .mm-said{padding:0 9px;font-size:11.5px}
.mm-said a{pointer-events:none}.mm-said :is(pre,table){overflow:hidden}.mm-said :is(th,td){white-space:nowrap}
.mm-cell>.mm-said{flex:0 1 auto}.mm-none{display:none}
.mm-fade{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}
.mm-chips{display:flex;flex-wrap:wrap;gap:4px 5px;margin:0;padding:6px 14px 10px;list-style:none}
.mm-small .mm-chips{padding:4px 9px 7px}
.mm-chips[hidden],.mm-chips li[hidden]{display:none}
.mm-chips li{max-width:100%;overflow-wrap:anywhere;box-sizing:border-box;margin:0;padding:1px 7px;border:1px solid var(--mm-line);border-left:2px solid var(--mm-id);
border-radius:3px;font-size:11px;line-height:1.55;color:var(--mm-ink);background:var(--mm-ground);cursor:pointer}
.mm-chips li.mm-more{border-color:transparent;background:none;color:var(--mm-dim)}
.mm-group:hover,.mm-cell:hover,.mm-chips li:not(.mm-more):hover{border-color:var(--mm-accent)}
.mm-cell.mm-focus{border-color:var(--mm-accent);background:var(--mm-wash)}.mm-viewport:focus{outline:none}
.mm-sub{display:none;margin-left:.6em;color:var(--mm-dim)}
.mm-rows .mm-chips{flex-direction:column;align-items:stretch;gap:6px}
.mm-rows .mm-chips li{padding:4px 9px;font-size:12px}.mm-rows .mm-sub{display:inline}
.mm-excerpt{display:none}
.mm-brief>.mm-said{flex:none}.mm-brief>.mm-said>*{display:none}
.mm-brief>.mm-said>.mm-excerpt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--n);overflow:hidden;margin:0;color:var(--mm-dim)}
.mm-cell{--z:1}
.mm-cell>.mm-name{font-size:calc(15px*var(--z))}
.mm-cell>.mm-said{font-size:calc(12.5px*var(--z))}
.mm-cell .mm-chips li{font-size:calc(11px*max(var(--z),.9))}.mm-cell.mm-rows .mm-chips li{font-size:calc(12px*var(--z))}
.mm-ghost{position:absolute;transform-origin:0 0;pointer-events:none}
.mm-ghost>.mm-name{visibility:hidden}
li.mm-ghost{color:transparent}
.mm-md{--mm-tint:color-mix(in oklab,var(--mm-ink) 9%,transparent);color:color-mix(in oklab,var(--mm-ink) 80%,var(--mm-fill))}
.mm-md :is(p,ul,ol,pre,table,blockquote){margin:0 0 .75em}
.mm-md strong{font-weight:700;color:var(--mm-ink)}.mm-md em{font-style:italic}
.mm-md a{color:var(--mm-accent);text-decoration:underline;text-underline-position:from-font}
.mm-md ul{padding-left:1.5em;list-style:disc}.mm-md ol{padding-left:1.5em;list-style:decimal}
.mm-md li{margin:.25em 0}.mm-md li>:is(ul,ol){margin:.25em 0 0}.mm-md li::marker{color:var(--mm-dim)}
.mm-md :is(code,pre){font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace}
.mm-md code{padding:.1em .25em;border:1px solid var(--mm-tint);border-radius:.4em;background:var(--mm-tint);font-size:.9em;overflow-wrap:break-word}
.mm-md pre{padding:.8em 1em;border:0;border-radius:.75em;overflow-x:auto;font-size:.88em;line-height:1.55;white-space:pre;
background:color-mix(in oklab,var(--mm-accent) 10%,transparent);color:var(--mm-ink)}
.mm-md pre code{padding:0;border:0;background:none;font-size:1em;--shiki-foreground:var(--mm-ink)}.mm-md pre code .line{padding:0}
.mm-md table{display:block;width:auto;overflow-x:auto;border-collapse:collapse;font-size:.92em}
.mm-md :is(th,td){padding:.4em .8em;border:1px solid var(--mm-stroke);text-align:left;vertical-align:top;
font-size:1em;letter-spacing:normal;text-transform:none;color:inherit}
.mm-md th{font-weight:600;color:var(--mm-ink)}.mm-md tr:nth-child(even){background:color-mix(in oklab,var(--mm-ink) 5%,transparent)}
.mm-md blockquote{padding-left:1.2em;border-left:2px solid var(--mm-line);font-style:italic;color:var(--mm-dim)}
.mm-md hr{margin:1em 0;border:0;border-top:1px solid var(--mm-line)}
.mm-md :is(h5,h6){margin:0 0 .5em;font-size:1em;font-weight:600;color:var(--mm-ink)}
.mm-md :is(img,svg){max-width:100%;height:auto;margin:0}
html.mm-deck-page{--shiki-token-constant:oklch(var(--mm-edge-l) .12 250);--shiki-token-string:oklch(var(--mm-edge-l) .12 145);
--shiki-token-string-expression:oklch(var(--mm-edge-l) .12 145);--shiki-token-link:oklch(var(--mm-edge-l) .12 145);
--shiki-token-comment:var(--mm-dim);--shiki-token-keyword:oklch(var(--mm-edge-l) .14 20);--shiki-token-parameter:oklch(var(--mm-edge-l) .12 70);
--shiki-token-function:oklch(var(--mm-edge-l) .12 300);--shiki-token-punctuation:var(--mm-ink)}
.mm-hint{position:absolute;left:12px;bottom:10px;color:var(--mm-dim);font-size:11px;pointer-events:none}
.mm-open{position:absolute;right:10px;top:10px;display:none;padding:3px 9px;border:1px solid var(--mm-line);
border-radius:4px;background:var(--mm-ground);color:var(--mm-dim);font-size:12px}
.mm-open:hover{border-color:var(--mm-accent);color:var(--mm-ink);text-decoration:none}
html.mm-embedded .mm-open{display:block}
.mm-panel{display:flex;flex-direction:column;min-height:0;overflow:auto;padding:18px 24px 0;
border-left:1px solid var(--mm-line);background:var(--mm-fill)}
@media (max-width:980px){.mm-panel{border-left:0;border-top:1px solid var(--mm-line)}}
.mm-crumbs{display:flex;flex-wrap:wrap;gap:6px;min-height:18px;font-size:12px;color:var(--mm-dim)}
.mm-go{all:unset;cursor:pointer;color:var(--mm-accent)}
.mm-go:hover,.mm-go:focus-visible{text-decoration:underline}
.mm-card-view{flex:1}
.mm-card-title{margin:22px 0 14px;font-size:30px;font-weight:700;line-height:1.25;overflow-wrap:anywhere;
text-transform:none;letter-spacing:-.015em;color:var(--mm-ink)}
.mm-lead{font-size:14px;line-height:1.6;color:var(--mm-ink)}
.mm-read{margin-left:12px;font-size:12px;font-weight:400;letter-spacing:normal;white-space:nowrap;color:var(--mm-accent)}
.mm-body{font-size:13.5px;line-height:1.65}
.mm-panel h3{margin:22px 0 8px;font-size:11px;font-weight:400;letter-spacing:.14em;text-transform:uppercase;color:var(--mm-dim)}
.mm-labels{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px}
.mm-label{padding:1px 8px;border-radius:4px;font-size:11px;font-weight:500;line-height:1.5;text-transform:lowercase;text-decoration:none}
:where(.mm-label){background:var(--mm-wash);color:var(--mm-dim)}
a.mm-label:hover{text-decoration:underline}
.mm-when{margin:0 0 12px;font-size:12px;color:var(--mm-dim)}
.mm-desc{margin:0 0 12px;font-size:14px;line-height:1.6;color:var(--mm-dim)}
.mm-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.mm-list .mm-list{margin-top:8px;padding-left:12px;border-left:2px solid var(--mm-id)}
.mm-entry{display:grid;grid-template-columns:minmax(0,1fr) max-content;align-items:center;gap:12px;min-height:48px;box-sizing:border-box;
padding:9px 14px;border:1px solid var(--mm-line);border-radius:4px;background:var(--mm-ground);cursor:pointer}
.mm-entry:hover{border-color:var(--mm-stroke);background:var(--mm-raised)}
.mm-entry::after{content:"";width:8px;height:8px;margin:0 4px;border:solid var(--mm-dim);border-width:1.5px 1.5px 0 0;transform:rotate(45deg)}
.mm-entry .mm-go{font-size:18px;font-weight:550;line-height:1.25;letter-spacing:-.015em;color:var(--mm-ink)}
.mm-entry .mm-go:hover{text-decoration:none}.mm-entry .mm-go:focus-visible{outline:2px solid var(--mm-stroke);outline-offset:2px}
.mm-entry p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;
margin:3px 0 0;font-size:13px;line-height:1.4;color:var(--mm-dim)}
.mm-rel{margin:0;padding:0;list-style:none}
.mm-rel li{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;padding:3px 0;font-size:13px}
.mm-arrow{color:var(--mm-dim)}
.mm-quiet-text{color:var(--mm-dim);font-size:12px}
.mm-steps{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;margin-top:24px;
padding:12px 0 14px;border-top:1px solid var(--mm-line);background:var(--mm-fill)}
.mm-step{width:44px;height:32px;border:1px solid var(--mm-line);border-radius:4px;background:none;color:var(--mm-ink);
font:inherit;cursor:pointer}
.mm-step:hover:not(:disabled){border-color:var(--mm-accent)}
.mm-step:disabled{opacity:.3;cursor:default}
.mm-count-text{color:var(--mm-dim);font-size:12px}`.replace(/\n/g, "");
