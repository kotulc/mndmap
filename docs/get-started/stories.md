---
title: Tell a story
description: Start a presentation from a template, fill it from system cards, and publish it
---

# Tell a story

**A story is a Markdown page with a slide for each point.** You write it where the rest of your docs are, in your own
editor or with an agent. The player only plays it.

## Start from a template

```sh
mndmap new                                        # the templates
mndmap new explain docs/how-we-sell.md --title "How we sell"
mndmap check docs/how-we-sell.md                  # every problem, by its place
```

| Template | For | Its slides |
|---|---|---|
| `explain` | someone new to it | the problem, the parts, how it works, the part that matters most, where to start |
| `case` | someone who decides | where we are, what it costs, the proposal, what it takes, what you need from them |
| `options` | a team that has to agree | the question, the options, how they stand, what you suggest |
| `update` | people who follow the work | one line, the numbers, where things stand, what comes next, where you need help |
| `loop` | something that repeats | why it goes round, one turn, what sets the pace |

The page plays at once, with words that say what belongs where. Each slide has a note for its author, as a comment
(`<!-- note: … -->`). A presentation never shows notes, but they stay in the file, so take each out once it is dealt with.

## Fill it from a system

```sh
mndmap new explain docs/how-we-sell.md --system https://mndspace.io/
```

The slides about parts and how they work are then drawn from the site's [system cards](/configure/system-cards), and change when
the cards do. A slide takes one line to draw a system's diagram: [the layouts](/configure/system-cards) are `flow`, `links`, `around` and `map`.

## Publish it

| Where | How |
|---|---|
| Any page of an MndSite site | Put the file in the site's assets, and show it with a [`stack` block](https://kotulc.github.io/mndsite/customize/presentations/) |
| A card in MndFlow | Name the page that plays it on the card: `presentation: /talk/` |
| Your own page or app | [Embed it](/advanced/embedding) |
