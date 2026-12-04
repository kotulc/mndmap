---
title: Cards
description: A page read as a deck of cards, one per heading, that open to show their sections
---

# Cards

Every page is read as a deck: one card per heading, read one at a time. Each card says one thing, opens to show its sections, and lists what is related to it. Nothing is added to the page: the cards are inferred from it as written, and shown only through the [cards view](#cards-view).

````markdown
# mndsite

Markdown in, static site out.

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

A Mermaid flowchart in a section is drawn in the card's detail, not shown as its source, in the colours of the page or host showing it.

Pages are read as they are written: nothing needs reshaping. Only pages and sections are cards; everything else, lists and tables included, is a card's detail. Closed, a card shows its description and text as written when all of it fits, else an excerpt, with its sections as chips (those that don't fit are counted); a section without sections shows its text, fading out where the room ends.

The whole site is one deck: folders hold pages, pages hold their cards, and Esc zooms out from a section to its page, folder and the site. A card's address is its page's url and anchor (`/about#ingest`), so a host can switch between a page and its cards in place. With `cards` set in [configuration](../reference/config.md), the build also writes it as a page of its own, `site.html`, for trying a deck outside a host.

## Cards view

With `view` set in [configuration](../reference/config.md), the build writes what a host needs to show the whole site as cards in place. In mndsite, the **Browse Pages** button opens it: the deck replaces the page's text, in the site's own colours and font, at the overview, with the page you were on picked.

| | |
|---|---|
| where it opens | the overview, the page picked; a page loaded with a card's address (`/about/#/about#ingest`) opens at that card; an old part's address (`#ingest.item`) at its heading |
| the site, a folder | every page is a tile sized by what it says, coloured by its top folder, showing an excerpt and its sections as chips; a folder is a box of its pages' tiles where there is room, else a tile naming them |
| a page | its sections as tiles, their own sections as chips (rows, where there is room) |
| zooming out | Esc first drops a picked section, telling its page again; then goes out a scene (to where a card was clicked open), until the site; held, straight to the site; any page's cards can be walked into |
| where you are | the address and sidebar follow the card in focus (the panel's breadcrumbs show its place): its page, folder (`/features/`) or the site (`/`); the page loaded stays, so the deck runs on |
| the window | the deck fills it between the navbar and the support banner; the page doesn't scroll and the footer is hidden |
| where it closes | Browse Pages again: the page it was opened on, where it was scrolled; any link out (the sidebar, a label, "Read the page ↗"), that link's page |
| how text looks | as the site's pages do: code, tables, quotes and lists, code coloured by the site's own Shiki variables |
| the Browse page | still lists search results and labels; without a deck, the button leads there |
| titles | a page's frontmatter `title`, else its file's name, as mndsite names it in the sidebar |
| drawings | flowcharts in the panel fill its width, in the site's colours; clicked, full size over the stage |
| layers | overview, folder, page, section, then the page's text: Enter goes down one, Esc comes back up one. Esc (or Backspace) on a page opens the cards at the card read from them (else the page's own) |

`view` writes three files to the assets folder: the site's deck (`site.json`, its links from the site's root: `base`, else `/`), `runtime.js` and `cards.css`. Nothing is put in the pages. A host loads them, sets the deck's colours (`--mm-*`), and calls `mndmap.mount(element, deck, run)`; while the deck is open, the url's hash is the card in focus. mndsite's side is `mndsite/components/CardsView.jsx` in this repo's copy.

| `run` | Means |
|---|---|
| `start`, `picked` | the card it opens at, and the one picked in it |
| `signal` | aborted, stops the deck listening |
| `focused(id)` | hears of each card opened |
| `label({ key, term })` | a page's label as the host shows it: `{ text, href, cls }`, or null to leave it out |

## Reading a deck

| Move | Does |
|---|---|
| ← ↑ ↓ → | pick the nearest tile that way, without zooming; a folder's pages are picked like any tile |
| Enter | open the tile picked; its chips are then tiles. A tile with no parts (or the card in focus, nothing picked) is read: its page, at its heading |
| a double click on a tile or chip with no parts | read its page, at its heading |
| Esc, Backspace, a click on the ground | drop the pick, where the card in focus tells something itself (a section in focus: back to its page); else out a scene (a card opened by a click: back to where it was clicked), what was left being picked |
| Esc held, Home | out to the overview |
| Space, Shift+Space, the panel's → and ←, a swipe | the next card in reading order, the one before |
| a click on a tile or chip, a card named in the panel | open that card |
| a click on a flowchart in the panel | the flowchart full size over the stage; Esc or a click closes it |

A card with pages or sections fills the stage with them; one without is lit where it is drawn, and told in the panel. Moving the focus is one zoom: a window grows from the card to the whole stage (or shrinks back into it), and between branches goes out to what holds both, then in. Everything in a scene is in place before the zoom starts. The panel turns with it; relationships are listed there as Related, not drawn. Each card has its own address (`#ingest`), the same anchor as its heading on the page.

The panel tells the tile picked, else the card in focus; the address and sidebar wait for it to be opened. A folder with no page of its own (the overview, often) starts with its first page picked.

| Part | Shows |
|---|---|
| breadcrumbs | the cards holding it, from the site by its name |
| title | its name, with "Read the page ↗" after it |
| header | a page's labels, date and reading time, from its frontmatter, then its description |
| Pages, Sections | what it holds in reading order, each with an excerpt; a folder's pages under its name |
| Related | the cards it links to, or that link to it |
| foot | `page 3 of 23` or `section 4 of 6`, and the cards before and after |

