---
title: System cards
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

Every [visual](/visuals) takes system cards. These need them:

| `layout` | Shows |
|---|---|
| `flow` | What goes in, what each card passes on, and what comes out, worked out from the cards' `inputs` and `outputs`. It takes no `cards`: it is of the whole system, or `inside: checkout` |
| `links` | The cards, and the lines they state. All inside one card, they are drawn in its frame |
| `profile` | One card: what goes in, what comes out, and what it works with |
| `compare` | Two to four cards, asked the same questions |
| `board` | The cards in columns. `by` is `status`, `type` or `tag` |

`builds` steps through a drawing as in any other slide. A line is named by its ends:

```yaml
builds:
  - mark: [checkout, ledger, checkout->ledger]
    text: Checkout depends on Ledger to keep the paid orders.
```

## What a card shows

A card's colors, its icon and the details under its name come from the system's `look.yaml`, and how its lines are named and
colored from its [`relations.md`](https://mndspace.io/network/system-cards/). A slide draws them the same way the site and the diagram do.

## From code

```js
import { still, visual } from "mndmap";

const deck = visual(system, { layout: "links", cards: ["Checkout", "Ledger"], title: "How a sale is made" });
const svg = still(deck.slides[0], 0, "sale");
```

`visual` makes a deck of one slide from a system, for `Player` or `still`. It throws a `DeckError` that names a card it cannot find.
