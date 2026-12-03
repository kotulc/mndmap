---
title: mndmap
description: Cards and diagrams for static documentation, drawn from its markdown
---

# mndmap

Cards and diagrams for static documentation, drawn from the markdown it is published from. Every page is read as a deck of bite-sized cards, one per heading, that open to show their sections and list what is related, browsed in the host's cards view; a Mermaid flowchart is drawn in place. mndmap links everything to the site's pages, checks the links, and hands the site back as markdown for any static site builder to publish.

## How it works

```mermaid
flowchart LR
  md[Markdown<br>pages and fences] --> mndmap[mndmap build<br>draws, links, checks]
  mndmap --> out[Markdown<br>diagrams inline]
  mndmap --> pages[Diagram pages<br>gallery, inspect]
  out --> site[Site builder<br>mndsite, any]
  pages --> site
  click md "guide/flows"
  click mndmap "reference/cli"
  click out "guide/embedding"
  click pages "guide/embedding#diagram-pages"
  click site "guide/embedding#with-mndsite"
```

| Part | Does |
|---|---|
| [Cards](guide/cards.md) | a page as a deck of cards, one per heading, read one at a time |
| [Flows](guide/flows.md) | Mermaid flowcharts, drawn in mndflow's look, nodes linked to pages |
| [Linking](guide/linking.md) | how a node names a page, and how broken links are caught |
| [Embedding](guide/embedding.md) | static SVG or an interactive frame; each diagram's own page |
| [CLI](reference/cli.md) and [configuration](reference/config.md) | `mndmap build`, `mndmap check`, `mndmap.yaml` |
