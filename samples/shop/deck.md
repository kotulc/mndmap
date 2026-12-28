---
title: One set of cards, many ways to show them
description: The same card files arranged by each visual. The numbers and layers are made up for the example.
transition: morph
pace: 0
---

# One set of cards, many ways to show them

Each part of the shop is a Markdown file. A slide lists the files and names a visual.

## The parts of the shop

A grid: six parts, none above another.

```mndmap
layout: grid
cards: [customer, gateway, storefront, payments, orders, shipping]
```

## What happens at a checkout

Steps: the same cards, now in an order.

```mndmap
layout: steps
cards: [customer, gateway, storefront, payments, orders]
builds:
  - mark: [gateway]
    text: Everyone comes in by one door.
  - mark: [payments]
    text: No order is written until the money is taken.
```

## Who talks to whom

Links: the lines are the links inside the cards.

```mndmap
layout: links
cards: [customer, gateway, storefront, payments, orders, shipping]
```

## What each one owns, and what happens without it

Compare: the sections inside the cards, lined up.

```mndmap
layout: compare
cards: [storefront, payments, orders]
builds:
  - mark: [storefront.when-it-fails, payments.when-it-fails, orders.when-it-fails]
    text: Only payments can lose a sale.
```

## What rests on what

Layers: these cards are written on the slide itself.

```mndmap
layout: layers
```

### What customers see

#### Catalogue

#### Cart

#### Order status

### What the shop does

#### Take payment

#### Keep orders

#### Send parcels

### What it runs on

#### Database

#### Message queue

## A week in numbers

Numbers: a card that opens with a bold figure. In one unit, they get bars.

```mndmap
layout: numbers
```

### Carts started

**12,400**

Up a little on the week before.

### Checkouts reached

**5,100**

Most who leave do so at the delivery cost.

### Orders placed

**4,650**

Nine in ten who reach the checkout finish it.
