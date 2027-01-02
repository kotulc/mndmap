---
title: Cards and visuals
moved_from: /visuals/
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
| `compare` | the same questions asked of each: a matrix with its rows found for you | five cards at most; the same `##` sections in each |
| `layers` | things that rest on each other, the first on top | six cards at most |
| `timeline` | things at their times | each card's name opening with its time: `### 2024: First release`. The times are shown as written, evenly apart |
| `cycle` | steps that lead back to the first | three to eight cards |
| `matrix` | a table of cards: each a column, and what you ask of them the rows; or four parts, by two questions | `rows`, or `axes` and four cards ([below](#matrix)) |
| `numbers` | a figure each | a card that opens with a bold figure, such as `**4,650**`. Figures in one unit also get bars |
| `links` | how things connect | cards in files, with links between them |
| `flow` | what goes in, what each passes on and what comes out | [system cards](/configure/system-cards) with `inputs` and `outputs` |
| `around` | one card and everything it works with: `of: payments` | [system cards](/configure/system-cards) |
| `map` | everything in a system: a card for each part, with what it holds inside | system cards |
| `plot`, `figure` | numbers, and pictures: [Plots and figures](/configure/plots) | a table or a CSV file; a picture |
| `cards` | everything at once, each card with those it holds inside | |

## Matrix [#matrix]

`rows` names what to ask of every card. Each answer is a cell, a short list in it becomes chips, and a card with no answer
leaves its cell blank:

```yaml
layout: matrix
cards: [checkout, ledger, search]
rows: [Purpose, Inputs, Risk]
```

- A row is a `##` section of the cards, or a `####` heading under each `###` card written on the slide. `#####` headings under
  that are chips with words and icons of their own.
- [System cards](/configure/system-cards) also answer `description`, `purpose`, `inputs`, `outputs`, `maintains`, `parts`,
  `related`, `tags`, `type`, `status` and the names of their facts. An input has the color of the card it comes from.
- With `columns`, system cards are sorted into a table by two things. Each is one of `status`, `type`, `tag` and `part of`:

```yaml
layout: matrix
columns: tag
rows: status
```

- Columns are all one width, and a row is as high as its fullest cell.
- A build names a cell by card and row, and a chip by its number in the cell: `mark: [checkout.inputs, ledger.inputs.2]`.

For four parts, `axes` names what is little and what is much, across and then up. The four cards go top left, top right,
bottom left, bottom right:

```yaml
layout: matrix
axes:
  across: [Little work, Much work]
  up: [Little value, Much value]
```

## In every visual

- Builds work the same in all of them: `mark` and `show` name cards by id, which is the file's name
  (`payments`), and a section's is `payments.when-it-fails`.
- With `transition: morph`, a card on two slides in a row moves to its new place. A diagram fades in.
- A card named in `cards` keeps its color on every slide.
- On a phone, `steps` runs down the screen, and `layers`, `compare` and a matrix of more than
  two columns name what is inside a card without showing it.

## Icons, colors and pictures

A card's heading can open with a color, an icon, or both. Its first line can be a picture, which then fills the card's top:

```markdown
### :green store: Shop

![The counter in the morning](counter.jpg)

Sees what sells, hour by hour.
```

- Colors are `blue`, `cyan`, `green`, `yellow`, `orange`, `red`, `pink` and `purple`.
- Icons go by plain words, such as `person`, `store`, `clock`, `chart`, `document`, `gear` and `globe`. A word that is none is named as a problem, with the full list.
- A system card brings its own, from the system's look.

`samples/mndmap/deck.md` presents MndMap itself. `samples/shop/deck.md` shows one set of cards in many visuals, `samples/story/deck.md` shows timelines, cycles, matrices, icons and pictures, and `samples/site.md` uses a live site's pages.
