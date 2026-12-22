---
title: Three tools, one look
description: What mndmap, mndflow and mndsite each do, told as cards.
pace: 4
transition: shift
---

# Three tools, one look

Model it, present it, publish it.

The mnd suite is three tools that share one look. Each works alone; together they take an idea from
a diagram to a presentation to a published site.

## The suite at a glance

Click a card to open it; Esc, or the ground, goes back out.

```mndmap
layout: cards
```

### mndflow

Models a system as **blocks and relations**, and draws it from every side.

#### Models

One model holds the whole system. A diagram is a view of it, so a name changed once changes
everywhere.

#### Diagrams

- treemaps and context diagrams
- sequences and dataflows

Each is laid out for you.

#### Tours

A presentation played on the diagram itself: the camera goes from stop to stop, and each step lights
what it talks about.

### mndmap

Plays **slides that move**, from a text file. Holds the look and the motion the others share.

#### Slides

Boxes and lines, text, or cards like these. A thing kept across two slides moves to its new place.

#### Motion

Builds reveal one thing at a time:

- new parts fade in
- lines draw themselves
- the camera eases to what matters

#### The look

Four themes, one set of colours, one card. mndflow and mndsite take theirs from here.

#### The command

`mndmap check` lists every problem in a deck by its place, so an agent can write one and fix it.

### mndsite

Turns a **folder of Markdown** into a site: pages, search, feeds and a cards view.

#### Pages

Every file is a page, every folder a section of the sidebar. The folder is the only thing to
organise.

#### Cards view

The whole site as cards: open a folder, then a page, then its sections.

#### Decks

A page can hold a deck, and the reader plays it in place.

## How an idea travels

The same cards, told one at a time.

```mndmap
layout: cards
nodes:
  - { id: model, hue: 210 }
  - { id: present, hue: 290 }
  - { id: publish, hue: 165 }
builds:
  - mark: [model]
    text: It starts as a model.
  - focus: [model]
    text: A model is blocks, the relations between them, and views of both.
  - mark: [present]
    text: Then it is told.
  - focus: [publish]
    text: And then anyone can read it.
```

### Model

Say what there is and how it fits together.

#### Blocks

The parts: a service, a person, a database, a document.

#### Relations

What joins them: uses, sends to, is part of.

#### Views

The same parts, drawn for one question at a time.

### Present

Put it in order and say one thing at a time.

#### Stops

A title, a line, and the part of the model it is about.

#### Steps

One key press each.

### Publish

Keep it where people already read: a static site any host can serve, with the presentation in the
page it belongs to.

## Browse the suite

The same three tools, each in its own hue: ↓ ↑ pick a card to read it, click to open it.

```mndmap
layout: cards
hues: card
transition: zoom
```

### mndflow

Models a system once and draws it from every side.

#### Models

One model holds the whole system, in plain text.

##### Blocks

Services, people, stores and documents.

##### Relations

Uses, sends to, is part of.

#### Diagrams

Each a view of the model, laid out for you.

##### Treemaps

What holds what.

##### Flows

What happens, in order.

#### Tours

A presentation played on the diagram itself.

### mndmap

Plays slides that move, from a text file.

#### Slides

Boxes and lines, text, or cards.

##### Builds

One thing revealed at a time.

##### Cards

Tiles that open into what they hold.

#### The look

Four themes and one card, shared by all three.

#### The command

`mndmap check` lists every problem in a deck.

### mndsite

Turns a folder of Markdown into a site.

#### Pages

Every file a page, every folder a section.

##### Search

Every page found from one box.

##### Feeds

Dated posts, for readers who subscribe.

#### Cards view

The whole site as cards.

#### Decks

A page can hold a deck, played in place.

## Where to look next

This deck is one Markdown page: `samples/suite.md`.

- each `##` is a slide
- under `layout: cards`, each `###` is a card, and each `####` a card inside it
- `docs/format.md` has the rest
