---
title: Cards
description: A page read as a deck of cards, one per heading, that open to show their sections
---

# Cards

A ```` ```cards ```` fence turns its page into a deck: one card per heading, read one at a time. Each card says one thing, opens to show its sections, and lists what is related to it. The page itself stays as written below the deck, for reading straight through.

````markdown
# mndsite

Markdown in, static site out.

```cards
```

## Ingest

Ingest mirrors the content folder into the site's page tree.

It hands [MDX pages](#build) to Build.
````

## From markdown to cards

| Markdown | Card |
|---|---|
| `#`, or the page title | the root: what the whole thing is |
| `##`, `###`, `####` | sections, and sections in them, in reading order |
| the first sentence, when a section opens with a paragraph | the card's one-line meaning |
| the rest of the section, lists included | its detail, told in the panel when it is in focus |
| a link to a heading in the page: `[MDX pages](#build)` | a relationship, labelled by the link's text |
| a section naming another section's heading | a relationship, unlabelled |
| a link to another page | a link in the panel, checked like any other |

A Mermaid flowchart or a `sitemap` fence in a section is drawn in the card's detail, not shown as its source.

Pages are read as they are written: nothing needs reshaping. Only pages and sections are cards; everything else, lists and tables included, is a card's detail. Closed, a card shows its description and text as written when all of it fits, else an excerpt, with its sections as chips (those that don't fit are counted); a section without sections shows its text, fading out where the room ends.

With `cards` set in [configuration](../reference/config.md), the whole site is also one deck: folders hold pages, pages hold their cards, and Esc zooms out from a section to its page, folder and the site. A card's address is its page's url and anchor (`/about#ingest`), so a host can switch between a page and its cards in place.

## Cards view

With `toggle` set in [configuration](../reference/config.md), every page carries a **Page | Cards** switch (top right) instead of needing a fence. Cards replaces the page's text with the site's deck, opened at this page, in the site's own colours and font; Page puts the text back.

| | |
|---|---|
| where it opens | the section being read (the last heading in the top third of the window), else the page's card |
| the site, a folder | every page is a tile sized by what it says, coloured by its top folder, showing an excerpt and its sections as chips; a folder is a box of its pages' tiles where there is room, else a tile naming them |
| a page | its sections as tiles, their own sections as chips (rows, where there is room) |
| zooming out | Esc goes back to where the card was opened from, else out a level, until the site; held, straight to the site; any page's cards can be walked into |
| where you are | the address and sidebar follow the card in focus (the panel's breadcrumbs show its place): its page, folder (`/features/`) or the site (`/`); the page loaded stays, so the deck runs on |
| the window | the deck fills it between the navbar and the support banner; the page doesn't scroll and the footer is hidden |
| where it closes | the page and heading of the card in focus: another page by the router, a folder or the site on this page; "Read the page ↗" does the same |
| remembered | the reader's choice holds across pages |
| a `cards` fence | dropped from the page: the cards view shows the deck |

`toggle` names an MDX component, by its path from the content folder; the build imports it atop each page and tells it the assets folder and the page's url. The site's deck is written once, `_assets/mndmap/site.json`, its links from the site's root (`base`, else `/`) so it reads the same from every page; while it is open, the url's hash is the card in focus (`#/about#ingest`). mndsite's is in this repo's copy (`mndsite/site/components/CardsView.jsx`, synced by mndsite's `components:`). It loads the deck's script and styles from the assets, sets the deck's colours (`--mm-*`) from the site's, and mounts the deck with `mndmap.mount(element, deck, { start, signal, focused })`; `focused(id)` hears of each card focused.

## Reading a deck

| Move | Does |
|---|---|
| → ↓ Space, swipe left, the panel's → | the next card in reading order |
| ← ↑, swipe right, the panel's ← | the one before |
| Esc, Backspace, a click on the ground | back out to where this card was opened from, else to the card that holds it |
| Esc held, Home | out to the overview |
| a click on a tile or chip, a card named in the panel | that card |

A card with pages or sections fills the stage with them; one without is lit where it is drawn, and told in the panel. Moving the focus is one zoom: a window grows from the card to the whole stage (or shrinks back into it), and between branches goes out to what holds both, then in. Everything in a scene is in place before the zoom starts. The panel turns with it; relationships are listed there, not drawn, for now. Each card has its own address (`#ingest`), the same anchor as its heading on the page.

## Options

```` ```cards ```` takes `height` (the frame's, default 640) and `mode`. Decks are framed (`interactive`) by default; `static` draws a still poster whose blocks open the deck at that card.
