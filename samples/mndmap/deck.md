---
title: Presentations that move
description: How MndMap turns a page of writing into slides.
pace: 3
---

# Presentations that move

Write a page. Present it. Keep one file.

## A page goes in, a presentation comes out

Nothing is drawn by hand.

The page is ordinary Markdown. It stays readable as a page, on GitHub or on a site, and plays as slides
in MndMap.

```mndmap
nodes:
  - { id: page, label: Your page, role: folder, icon: content_text, colour: 1 }
  - { id: mndmap, label: MndMap, colour: 3 }
  - { id: slides, label: Your slides, icon: content_list, colour: 5 }
edges:
  - { from: page, to: mndmap }
  - { from: mndmap, to: slides }
builds:
  - mark: [page]
    text: You write plain text, in any editor.
  - show: [slides, mndmap->slides]
    text: MndMap lays out the drawings and plays them.
```

## What stays, moves

The page and the slides just moved apart. The new blocks are what MndMap does in between.

A block on two slides in a row glides to its new place, so nobody has to find it again. Only what is
new fades in.

```mndmap
transition: morph
nodes:
  - { id: page, label: Your page, role: folder, icon: content_text, colour: 1 }
  - { id: check, label: Check, colour: 3 }
  - { id: arrange, label: Arrange, colour: 3 }
  - { id: play, label: Play, colour: 3 }
  - { id: slides, label: Your slides, icon: content_list, colour: 5 }
edges:
  - { from: page, to: check }
  - { from: check, to: arrange }
  - { from: arrange, to: play }
  - { from: play, to: slides }
builds:
  - mark: [check]
    text: Check lists every mistake by its place in the page.
  - mark: [arrange]
    text: Arrange places the blocks and routes the lines, to fit the screen.
  - mark: [play]
    text: Play shows one point for each key press.
```

## Each section is a slide

You already know how to write one.

```mndmap
layout: right
nodes:
  - { id: heading, label: Its heading, colour: 1 }
  - { id: first, label: Its first paragraph, colour: 1 }
  - { id: block, label: Its mndmap block, colour: 1 }
  - { id: rest, label: Everything else, colour: 1 }
  - { id: title, label: The title, colour: 5 }
  - { id: line, label: The line under it, colour: 5 }
  - { id: drawing, label: The drawing and its steps, colour: 5 }
  - { id: notes, label: Notes beside the slide, colour: 5 }
edges:
  - { from: heading, to: title }
  - { from: first, to: line }
  - { from: block, to: drawing }
  - { from: rest, to: notes }
builds:
  - mark: [block, drawing]
    text: The block names what to draw and what each key press reveals.
  - mark: [rest, notes]
    text: The rest is kept for readers, off the slide.
```

## Pick the shape that fits

The same cards can be shown in any of these. Click one to open it.

```mndmap
layout: grid
builds:
  - mark: [steps]
    text: Things in an order become steps.
  - mark: [compare]
    text: The same questions asked of each become a comparison.
  - mark: [diagram]
    text: Cards that link to each other become a diagram.
```

### Grid

Things of equal rank, like these.

### Steps

Things that happen in an order.

### Compare

The same questions, asked of each.

### Layers

Things that rest on each other.

### Numbers

One figure each, with bars when they share a unit.

### Diagram

How things connect, drawn from the links between them.

## Numbers draw themselves

A small table is a plot. These are real results from [model-arlu](https://github.com/kotulc/model-arlu).

Test accuracy on Cora, the mean of four runs. Each paper is sorted by topic, using its links to others.
Random links are added to see what misleads it.

```mndmap
layout: plot
label: Papers sorted right
rules:
  - { at: 0.59, label: Using no links }
builds:
  - mark: [every-link-the-same]
    text: Trusting every link works until false ones are added.
  - show: [by-shared-words]
    text: Weighing each link by the words two papers share holds up.
```

| Random links for each real one | Every link the same | By shared words |
|---|---|---|
| 0 | 0.788 | 0.691 |
| 1 | 0.624 | 0.686 |
| 2 | 0.539 | 0.689 |
| 4 | 0.372 | 0.673 |

## Pictures explain themselves

This is the player, showing this deck.

![MndMap's player with this deck open: slides down the left, the picked slide large, its notes under it](player.png)

```mndmap
layout: figure
notes:
  - { at: [11, 18], label: Every slide, text: Every slide is a tile with its drawing. }
  - { at: [92, 20], label: The slide picked, text: The picked slide is shown large. Press it to fill the screen. }
  - { at: [84, 73], label: Its notes, text: The rest of the section is here for whoever is reading. }
builds:
  - show: [1]
  - show: [2]
  - show: [3]
```

## Play it anywhere

One file, wherever your readers are.

```mndmap
link: { title: Open the player, url: "https://kotulc.github.io/mndmap/play/" }
nodes:
  - { id: page, label: Your page, role: folder, icon: content_text, colour: 1 }
  - { id: player, label: The player, colour: 5, body: "In a browser, nothing to install" }
  - { id: site, label: A MndSite page, colour: 5, body: "Closed as a stack, opened full screen" }
  - { id: app, label: Your own app, colour: 5, body: "As a React component" }
edges:
  - { from: page, to: player }
  - { from: page, to: site }
  - { from: page, to: app }
builds:
  - mark: [player]
    text: Open a file, or give the player an address.
  - mark: [site]
    text: One short block puts a deck in a page.
  - mark: [app]
    text: Developers can place the player in their own pages.
```
