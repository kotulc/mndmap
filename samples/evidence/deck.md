---
title: Evidence on a slide
description: Plots from a table or a file, and pictures with notes on them.
pace: 0
---

# Evidence on a slide

Numbers and pictures, told a step at a time.

## When links mislead

Sorting papers by topic, as random links are added to the real ones.

```mndmap
layout: plot
label: Papers sorted right
rules:
  - { at: 0.59, label: Using no links }
builds:
  - mark: [every-link-the-same]
    text: Trusting every link is best while all are true, then falls below using none.
  - show: [by-shared-words]
    text: Weighing each link by the words two papers share holds up.
  - mark: [2]
    text: With two random links for each real one, it is 0.15 ahead.
```

| Random links for each real one | Every link the same | By shared words |
|---|---|---|
| 0 | 0.788 | 0.691 |
| 1 | 0.624 | 0.686 |
| 2 | 0.539 | 0.689 |
| 4 | 0.372 | 0.673 |

Test accuracy on Cora, the mean of four runs: [model-arlu](https://github.com/kotulc/model-arlu)'s `links.py`.

## What each part is for

How far a score falls when that part is taken out.

```mndmap
layout: plot
label: Score lost
builds:
  - mark: [Copies]
    text: Without its copies of the past, recall falls from 1.00 to 0.50.
```

| Part | Score lost |
|---|---|
| Copies | 0.50 |
| Match | 0.49 |
| Telling and doubt | 0.36 |
| More rounds | 0.26 |

Recall, look-ups and mazes, each the task that part matters most to.

## The same numbers from a file

`links.csv` holds the results; the block names the columns to draw.

```mndmap
layout: plot
kind: bar
data: links.csv
x: wrong
y: [even, like]
label: Papers sorted right
```

## Around the player

One bar, the slides, and the one picked.

![MndMap's player with a deck open](player.png)

```mndmap
layout: figure
notes:
  - { at: [20, 10.5], label: The deck's name, text: The ribbon holds the open deck's name and its tools. }
  - { at: [10, 26], label: Every slide, text: Each slide is a tile with its drawing. }
  - { at: [45, 41], label: The slide picked, text: The picked slide is shown large; press it for the whole screen. }
builds:
  - show: [1]
  - show: [2]
  - show: [3]
```
