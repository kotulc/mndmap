---
title: System cards
moved_from: /system-cards/
description: Show a system's cards on a slide, and present a whole system without writing a deck
---

# System cards

A system card is a short Markdown file about one thing, with lines such as `description:`, `inputs:` and `uses:`. MndMap
reads them as they are: each card brings its icon, color, status and tags, and the lines between them.

## Two ways to name them

**A system file.** A site built with MndSite publishes its cards as `system.json`. Name it at the top of the page, and slides
name its cards by id:

````md
---
title: How we sell
system: system.json
---

## How a sale is made

Each line says how one works with another.

```mndmap
layout: links
cards: [checkout, payments, ledger]
```
````

**Card files beside the page.** With no `system`, `cards: [checkout, payments]` reads `checkout.md` and `payments.md`. They
are read together, so they still know each other.

## What a slide can show

Every [visual](/configure/visuals) takes system cards. These need them:

| `layout` | Shows |
|---|---|
| `flow` | What goes in, what each card passes on, and what comes out, worked out from the cards' `inputs` and `outputs`. It takes no `cards`: it is of the whole system, or `inside: checkout` |
| `around` | One card, `of: checkout`, and everything it works with, wherever that is in the system |
| `map` | Everything, the larger the more there is in it. `inside: checkout` for one card's own parts |
| `links` | The cards, and the lines they state. All inside one card, they are drawn in its frame |
| `profile` | One card: what goes in, what comes out, and what it works with |
| `compare` | Two to four cards, asked the same questions |
| `matrix` | The same, asked what `rows` names, such as `[purpose, inputs, tags]`; or a table by two things, such as `columns: tag` and `rows: status` ([Matrix](/configure/visuals#matrix)) |
| `board` | The cards in columns. `by` is `status`, `type` or `tag` |

`builds` steps through a drawing as in any other slide. A line is named by its ends:

```yaml
builds:
  - mark: [checkout, ledger, checkout->ledger]
    text: Checkout depends on Ledger to keep the paid orders.
```

## Leave the slide for the system

On a site made with MndSite, a slide drawn from `system.json` has **Explore** in the bar (or press E). MndFlow opens in the
slide's place, where the slide is in the system: go inside a card, change the view, follow its links. Esc, or the slide's name
in the bar, brings the slide back, and the next step goes on with the deck.

## What a card shows

A card's colors, its icon and the details under its name come from the system's `look.yaml`, and how its lines are named and
colored from its [`relations.md`](https://mndspace.io/configure/system-cards/). A slide draws them the same way the site and the diagram do.

## From code

```js
import { still, visual } from "mndmap";

const deck = visual(system, { layout: "links", cards: ["Checkout", "Ledger"], title: "How a sale is made" });
const svg = still(deck.slides[0], 0, "sale");
```

`read_system([{ name, text }, …])` reads cards, `look.yaml` and `relations.md` from their text, where there is no `system.json`.

`story("explain", { system, title, source })` gives a whole [story](/get-started/stories) as a page, `source` being where `system.json` is from there. `visual` makes a deck of one slide from a system, for `Player` or `still`. It throws a `DeckError` that names a card it cannot find.
