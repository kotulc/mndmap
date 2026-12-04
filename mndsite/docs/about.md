---
title: About
description: How mndsite turns publication-ready Markdown into static pages, search, and feeds
categories:
  - reference
tags:
  - overview
  - pipeline
related:
  - title: Getting Started
    url: /getting-started
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.3
status: stable
---

# About mndsite

A portable static site renderer for publication-ready Markdown and MDX. Give MndSite
a content directory and `mndsite.yaml`. It mirrors the published pages, copies assets,
and builds navigation, search, and optional feeds into a static export.

![Build pipeline. Resolve site settings, ingest Markdown and assets, index pages, prepare optional feeds, and export the static site.](images/pipeline.svg)


## Purpose

Keep pages, frontmatter, and assets together in an ordinary content tree. Mndsite
mirrors that tree into a navigable website with page
metadata, search, and optional subscriptions. The CLI and container image produce the
same static export, with `dist/` as the default output directory.


## Publishing updates

Write dated posts alongside the rest of your content. Choose what to include in
the public [Feed](/updates), RSS, and JSON Feed through the same site config.
[Updates and subscriptions](/configuration#updates-and-subscriptions)

## Deployment flow [#pipeline-split]

Choose where the site will be served before running the production build. If it will
live at a subpath, set `BASE_PATH` during the build. For subscriptions, set
`rss.site_url` to the full public site URL, including any subpath.

![Deployment pipeline. Choose the public URL, run the production build, upload the output directory, and serve pages, assets, and feeds.](images/deployment.svg)

Upload the complete output directory, `dist/` by default. Your static host serves
the exported pages and assets. Feed readers fetch the subscription files from the
same site. [Deployment guide](/features/deployment)


## How It Works

Set `content` in `mndsite.yaml`, then run `node scripts/cli.js build --config mndsite.yaml`
from the renderer checkout. Ingest uses the source tree and `nav_order` for navigation,
and reads frontmatter for titles, descriptions, labels, and publication dates.
The export also includes a text index so readers can find matching headings and open
their reading cards. [Content Pipeline](/features/content-pipeline) · [Getting Started](/getting-started)


## Features

- **Find pages** by text or frontmatter labels. Share a search or filter using its URL. [Pages and Browse](/configuration#pages)
- **Read in sections** with optional collapsible cards, stable heading links, and a hint to continue to the next card. [Reading cards](/configuration#reading-cards)
- **Publish updates** as post cards, RSS, and JSON Feed. Recommend other feeds through an optional OPML blogroll. [Updates and subscriptions](/configuration#updates-and-subscriptions)
- **Adapt the site** with display settings, four themes, and optional custom components and assets. [Configuration](/configuration)

## Roadmap

The direction is to make long documents easier to explore while keeping full
articles, heading links, and the source tree intact. Reading cards and section
search already follow that model. Future experiments can explore showing selected
sections in discovery while leaving content preparation and hosting to the author.
