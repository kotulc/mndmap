---
title: How mndsite builds a site
description: From a folder of Markdown to a static site, in one pass.
pace: 2
transition: fade
---

# How mndsite builds a site

A site from a folder you already keep.

You write **Markdown**, the way you already do, and mndsite turns the folder into a site:

- a page for every file, in the folder's order
- search, and the whole site as cards
- nothing to host but static files

This page walks through what happens between the folder and the site.

## Markdown in, a static site out

One build turns a folder of Markdown and one YAML file into pages.

The folder is the site's content: its files become pages, its subfolders become sections of the
sidebar, and a number at the start of a name (`01-`) sets the order. `mndsite.yaml` holds
everything else: the site's name, its theme, where it is served from.

```mndmap
nodes:
  - { id: content, label: Markdown folder, kind: file, icon: data_file }
  - { id: config, label: mndsite.yaml, kind: file, icon: data_file }
  - { id: mndsite, label: mndsite }
  - { id: site, label: Static site }
edges:
  - { from: content, to: mndsite }
  - { from: config, to: mndsite }
  - { from: mndsite, to: site }
builds:
  - show: [site, mndsite->site]
    text: Any static host can serve what it makes.
```

Nothing runs once it is built. A static host, a bucket or a folder on a disk can serve it.

## Inside, two steps

The same parts, opened up.

**Ingest** reads the folder once. It mirrors every Markdown file into an MDX page and writes the
indexes the reader's side will need.

**Next** renders what ingest wrote, every page at build time, with nothing left to run.

```mndmap
nodes:
  - { id: content, label: Markdown folder, kind: file, icon: data_file }
  - { id: config, label: mndsite.yaml, kind: file, icon: data_file }
  - { id: ingest, label: Ingest }
  - { id: build, label: Next build }
  - { id: site, label: Static site }
edges:
  - { from: content, to: ingest, label: pages }
  - { from: config, to: ingest, label: settings }
  - { from: ingest, to: build, label: .mdx + metadata }
  - { from: build, to: site }
builds:
  - mark: [ingest]
    text: Ingest mirrors the folder into pages and writes the site's metadata.
  - mark: [build]
    text: Next.js renders every page once, at build time.
```

## What ingest writes

Every reader-facing index comes from the same pass.

Because one pass writes them all, the sidebar, search and the cards view never disagree about
what the site holds.

```mndmap
layout: down
nodes:
  - { id: ingest, label: Ingest }
  - id: pages
    label: pages/
    kind: file
    icon: data_file
    body: An `.mdx` page for each Markdown file, its folder kept.
  - id: meta
    label: site-meta.json
    kind: file
    icon: data_file
    body: Titles, order and the sidebar.
  - id: search
    label: search-index.json
    kind: file
    icon: data_file
    body: Every page's words, for search.
  - id: cards
    label: cards.json
    kind: file
    icon: data_file
    body: |
      Each page and section as a card:
      - its title and excerpt
      - where it sits
edges:
  - { from: ingest, to: pages }
  - { from: ingest, to: meta }
  - { from: ingest, to: search }
  - { from: ingest, to: cards }
builds:
  - show: [pages, ingest->pages]
    text: Each Markdown page becomes an MDX page.
  - show: [meta, ingest->meta, search, ingest->search]
    text: Page records and search text are indexed.
  - show: [cards, ingest->cards]
    mark: [cards]
    focus: [ingest, cards]
    text: And the whole site as a deck of cards.
```

## The reader's side

Pages, search and the cards view all read those files.

A reader lands on a page. Search reads `search-index.json` in the browser, with no server to ask.
**Browse Pages** opens the same site as cards, from `cards.json`: every page and section a card,
laid out by the folder's shape.

```mndmap
nodes:
  - { id: reader, label: Reader, kind: actor }
  - { id: site, label: Static site }
  - { id: search, label: search-index.json, kind: file, icon: data_file }
  - { id: cards, label: cards.json, kind: file, icon: data_file }
edges:
  - { from: reader, to: site }
  - { from: site, to: search, label: search }
  - { from: site, to: cards, label: Browse Pages }
builds:
  - mark: [site->cards]
    text: Browse Pages opens the site as cards.
```

## Where to go next

Start with a folder you already have.

Point mndsite at it, give it a name in `mndsite.yaml`, and build. The rest of these docs cover
themes, the sidebar's order, and publishing under a path.
