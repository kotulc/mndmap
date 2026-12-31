---
title: Plots and figures
moved_from: /plots/
description: Draw a table's numbers, or show a picture with notes on it, a step at a time
---

# Plots and figures

**A plot draws the table in its section. A figure shows the picture in its section, with notes on it.**
Both step like any other slide, and the page keeps the table and the picture for its readers. Draft: the
shape is still moving.

## A plot

````markdown
## When links mislead

Sorting papers by topic, as random links are added to the real ones.

```mndmap
layout: plot
label: Papers sorted right
rules:
  - { at: 0.59, label: Using no links }
builds:
  - show: [by-shared-words]
    text: Weighing each link by the words two papers share holds up.
  - mark: [2]
```

| Random links for each real one | Every link the same | By shared words |
|---|---|---|
| 0 | 0.788 | 0.691 |
| 1 | 0.624 | 0.686 |
| 2 | 0.539 | 0.689 |
````

The first column goes across. Each other column is a series, up to four: more colors than that cannot be
told apart, so use `y` to choose, or two slides.

| Key | Means |
|---|---|
| `kind` | `line`, `bar` or `scatter`. Default: `line` when the first column is numbers or dates (`2026-12-04`), else `bar` |
| `label` | what is measured, over the plot. Default: the column's name, when there is one series |
| `data` | a CSV file beside the page, in place of a table. Up to 40 rows are also written out in the overview |
| `x`, `y` | the column to go across, and the column or list of columns to draw, by name |
| `range` | the lowest and highest value shown: `[0, 1]`. Bars start at 0 unless this says otherwise |
| `rules` | values to compare with, each `at` a number with a `label` |

- **Builds** name a series by its heading as an id (`By shared words` is `by-shared-words`), and a row by its
  first cell as written (`2`, `Copies`).
- `show` draws a line in, or grows bars. `mark` on a series dims the others. `mark` on a row draws a line at
  it with its values, or on bars dims the rest.
- Bars lie on their side when their names would not fit under them.
- Point at a plot, or touch it, to read its values.
- In a YAML deck, `data` is a list of rows, the headings first.

## A figure

````markdown
## Around the player

One bar, the slides, and the one picked.

![The player with a deck open](player.png)

```mndmap
layout: figure
notes:
  - { at: [20, 10], label: The deck's name, text: The ribbon holds the open deck's name and its tools. }
  - { at: [10, 26], label: Every slide, text: Each slide is a tile with its drawing. }
builds:
  - show: [1]
  - show: [2]
```
````

- `at` is a place on the picture, in hundredths: across, then down.
- `label` sits beside the note's number. `text` is the slide's line when a build shows or marks the note.
- A note's id is its number, unless it has an `id`.
- A picture alone needs no block: a section with nothing but its words and one picture shows the picture.
- On a phone, a note shows its number until its step comes or it is pressed.
- `before` lays an older picture over it, to wipe away by dragging or with the arrow keys. `names` says what each of the
  two is called:

```yaml
layout: figure
before: site-2020.png
names: [2020, Today]
```

`samples/evidence/deck.md` has all of these.
