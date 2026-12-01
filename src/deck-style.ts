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
.mm-count{flex:none;padding:0 5px;border:1px solid var(--mm-line);border-radius:3px;font-size:11px;color:var(--mm-dim)}
.mm-face{padding:0 14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--mm-dim)}
.mm-group,.mm-cell{position:absolute;box-sizing:border-box;overflow:hidden;border-radius:5px;border:1px solid var(--mm-line);cursor:pointer}
.mm-group{border-top:2px solid var(--mm-id)}
.mm-group>.mm-name{padding-top:9px}.mm-group>.mm-name .mm-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mm-cell{contain:strict;display:flex;flex-direction:column;border-left:3px solid var(--mm-id);background:var(--mm-fill)}
.mm-cell>.mm-name,.mm-cell>.mm-chips{flex:none}
.mm-small>.mm-name{padding:7px 9px 3px}.mm-small>.mm-name .mm-count{display:none}
.mm-break>.mm-name .mm-title{overflow-wrap:anywhere}
.mm-said{flex:0 1 auto;min-height:0;overflow:hidden;padding:0 14px;font-size:12.5px;line-height:1.5;color:var(--mm-dim)}
.mm-small .mm-said{padding:0 9px;font-size:11.5px}
.mm-said p,.mm-said ul,.mm-said ol,.mm-said pre,.mm-said table{margin:0 0 7px}
.mm-said ul,.mm-said ol{padding-left:17px}.mm-said ul{list-style:disc}.mm-said ol{list-style:decimal}
.mm-said pre{font-size:11px;overflow:hidden}.mm-said code{font-size:.92em}
.mm-said table{font-size:11.5px;border-collapse:collapse}.mm-said th,.mm-said td{padding:1px 8px 1px 0;text-align:left;vertical-align:top}
.mm-said table{display:table}.mm-said :is(th,td):nth-child(n+3){display:none}
.mm-said img,.mm-said svg{max-width:100%;height:auto;margin:0}.mm-said a{color:inherit;pointer-events:none}
.mm-cell>.mm-said{flex:0 1 auto}.mm-none{display:none}
.mm-fade{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}
.mm-chips{display:flex;flex-wrap:wrap;gap:4px 5px;margin:0;padding:6px 14px 10px;list-style:none}
.mm-small .mm-chips{padding:4px 9px 7px}
.mm-chips[hidden],.mm-chips li[hidden]{display:none}
.mm-chips li{max-width:100%;overflow-wrap:anywhere;box-sizing:border-box;margin:0;padding:1px 7px;border:1px solid var(--mm-line);border-left:2px solid var(--mm-id);
border-radius:3px;font-size:11px;line-height:1.55;color:var(--mm-ink);background:var(--mm-ground);cursor:pointer}
.mm-chips li.mm-more{border-color:transparent;background:none;color:var(--mm-dim)}
.mm-group:hover,.mm-cell:hover,.mm-chips li:not(.mm-more):hover{border-color:var(--mm-accent)}
.mm-cell.mm-focus,.mm-group.mm-focus{border-color:var(--mm-accent);background:var(--mm-wash)}
.mm-sub{display:none;margin-left:.6em;color:var(--mm-dim)}
.mm-rows .mm-chips{flex-direction:column;align-items:stretch;gap:6px}
.mm-rows .mm-chips li{padding:4px 9px;font-size:12px}.mm-rows .mm-sub{display:inline}
.mm-excerpt{display:none}
.mm-brief>.mm-said{flex:none}.mm-brief>.mm-said>*{display:none}
.mm-brief>.mm-said>.mm-excerpt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--n);overflow:hidden;margin:0}
.mm-cell{--z:1}
.mm-cell>.mm-name{font-size:calc(15px*var(--z))}
.mm-cell>.mm-said{font-size:calc(12.5px*var(--z))}.mm-cell>.mm-said pre{font-size:.88em;white-space:pre-wrap}
.mm-cell .mm-chips li{font-size:calc(11px*max(var(--z),.9))}.mm-cell.mm-rows .mm-chips li{font-size:calc(12px*var(--z))}
.mm-ghost{position:absolute;transform-origin:0 0;pointer-events:none}
.mm-ghost>.mm-name{visibility:hidden}
li.mm-ghost{color:transparent}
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
.mm-card-view .mm-eyebrow{margin-top:14px}
.mm-card-title{margin:6px 0 12px;padding-left:10px;border-left:3px solid var(--mm-id);font-size:20px;line-height:1.3;
text-transform:none;letter-spacing:normal;color:var(--mm-ink)}
.mm-lead{font-size:14px;line-height:1.6;color:var(--mm-ink)}
.mm-lead p,.mm-body p{margin:0 0 10px}
.mm-read{display:inline-block;margin:0 0 12px;font-size:12px}
.mm-body{font-size:13px;line-height:1.65;color:var(--mm-dim)}
.mm-body ul,.mm-body ol{margin:0 0 10px;padding-left:20px}
.mm-body ul{list-style:disc}.mm-body ol{list-style:decimal}
.mm-body code,.mm-lead code{padding:0 4px;border:1px solid var(--mm-line);border-radius:3px;font-size:.92em}
.mm-body pre{margin:0 0 10px;font-size:11.5px}.mm-body pre code{padding:0;border:0}
.mm-body table{margin:0 0 10px;font-size:12px}
.mm-body img{max-width:100%;height:auto}
.mm-panel h3{margin:22px 0 8px;font-size:11px;font-weight:400;letter-spacing:.14em;text-transform:uppercase;color:var(--mm-dim)}
.mm-parts{display:flex;flex-wrap:wrap;gap:6px}
.mm-part{padding:4px 10px;border:1px solid var(--mm-line);border-left:3px solid var(--mm-id);border-radius:3px;color:var(--mm-ink)}
.mm-part:hover,.mm-part:focus-visible{border-color:var(--mm-accent);text-decoration:none}
.mm-rel{margin:0;padding:0;list-style:none}
.mm-rel li{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;padding:3px 0}
.mm-arrow{color:var(--mm-dim)}
.mm-quiet-text{color:var(--mm-dim);font-size:12px}
.mm-steps{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;margin-top:24px;
padding:12px 0 14px;border-top:1px solid var(--mm-line);background:var(--mm-fill)}
.mm-step{width:44px;height:32px;border:1px solid var(--mm-line);border-radius:4px;background:none;color:var(--mm-ink);
font:inherit;cursor:pointer}
.mm-step:hover:not(:disabled){border-color:var(--mm-accent)}
.mm-step:disabled{opacity:.3;cursor:default}
.mm-count-text{color:var(--mm-dim);font-size:12px}`.replace(/\n/g, "");
