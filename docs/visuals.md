---
title: Cards and visuals
description: Write a card once, then show it as a grid, steps, a comparison, layers, numbers or a diagram
---

# Cards and visuals

**A card is a small Markdown file about one thing. A slide lists cards in order and names a visual to
show them.** The same card can be on many slides, in many decks, and is still an ordinary page. Draft:
the shape is still moving.

## A card

```markdown
---
title: Payments
type: service
status: active
---

Takes the money once, however often it is asked.

Tells [orders](orders.md "paid") when it has.

## When it fails

It retries for a minute, then tells the customer.
```

| Part | Becomes |
|---|---|
| `title` (or `name`, or the `# Heading`) | the card's name |
| `type`, `status` | the word and the mark on it in a diagram. `status` is `done`, `active`, `blocked` or `planned` |
| the text before the first `##` | what it says |
| each `##` section | a card inside it, which opens from it |
| a link to another card | a line to it in a diagram, named by the link's title (`"paid"`) |

## A slide of cards

````markdown
## What happens at a checkout

The same cards, now in an order.

```mndmap
layout: steps
cards: [customer, gateway, payments, orders]
```
````

A name in `cards` is a file beside the page (`payments` is `payments.md`), a section of one
(`payments#When it fails`), or, starting with `/`, a page of the site the deck's frontmatter names
(`site: https://example.org/docs/`). Such a page brings its title, summary and links, and the pages
under it.

Cards can also be written on the slide as `###` headings, in place of a `cards` list.

## The visuals

| `layout` | Use it for | Needs |
|---|---|---|
| `grid` | things of equal rank | |
| `steps` | things in an order | |
| `compare` | the same questions asked of each | five cards at most; the same `##` sections in each |
| `layers` | things that rest on each other, the first on top | six cards at most |
| `numbers` | a figure each | a card that opens with a bold figure, such as `**4,650**`. Figures in one unit also get bars |
| `links` | how things connect | cards in files, with links between them |
| `flow` | what goes in, what each passes on and what comes out | [system cards](/system-cards) with `inputs` and `outputs` |
| `plot`, `figure` | numbers, and pictures: [Plots and figures](/plots) | a table or a CSV file; a picture |
| `cards` | everything at once, sized by how much it says | |

- Builds work the same in all of them: `mark` and `show` name cards by id, which is the file's name
  (`payments`), and a section's is `payments.when-it-fails`.
- With `transition: morph`, a card on two slides in a row moves to its new place. A diagram fades in.
- A card named in `cards` keeps its color on every slide.
- On a phone, `steps` runs down the screen, and `compare` and `layers` name what is inside a card
  without showing it.

## Editing in the player

Open a page in the player and press **Edit**, or add `&edit` to its address:

- **Show as** changes the visual. It suggests the one that fits and says why another does not.
- **Cards, in order** is reordered by dragging, or with the arrows.
- **Text** is the slide's own Markdown.
- **Notes for the next edit** are kept in the page as comments. Readers never see them, and whoever
  works on it next, a person or an agent, does.

**Save** downloads the page. Only the lines you changed differ. Text inside a card file is edited in
that file.

`samples/mndmap/deck.md` presents MndMap itself. `samples/shop/deck.md` shows every visual, and `samples/site.md` uses a live site's pages.
