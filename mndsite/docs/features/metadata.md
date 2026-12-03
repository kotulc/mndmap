---
title: Metadata Display
categories:
  - features
tags:
  - frontmatter
  - facets
  - reading-time
related:
  - title: Getting Started
    url: /getting-started
  - title: Content Pipeline
    url: /features/content-pipeline
  - title: Metadata Contract
    url: /specifications/metadata
version: 0.3
status: stable
---

# Metadata Display

MndSite reads page frontmatter and body text during ingest. The result is a flat
page index that drives titles, navigation, discovery, and page chrome. Map source
keys under `frontmatter`; choose visible elements under `display`.
[Metadata Contract](/specifications/metadata)

## What renders where

| UI zone | Setting | Source |
|---|---|---|
| Breadcrumbs | `display.crumbs` | Current route and navigation labels |
| Date and reading time | `display.header` | Mapped `date` and `reading_time` values |
| Labels | `display.header` and `frontmatter.facets` | Facet values, linked to matching pages |
| Description | `display.toc` | First mapped description value |
| Page sections | `display.toc` | Compiled MDX headings and anchors |
| Related Pages | `display.toc` | Resolved internal links and frontmatter recommendations |
| Related Links | `related_links` and `display.toc` | Site-wide destinations and external article links |
| Recent Posts | Feed or subscriptions | Up to three selected dated posts |

## Frontmatter example

```yaml
---
title: My Post
date: 2026-01-15
description: A summary for the sidebar and cards.
reading_time: 4
categories: [guide]
tags: [yaml, markdown]
status: stable
related:
  - title: Configuration
    url: /configuration
---
```

The default facets are `categories`, `tags`, and `status`. Declare other dimensions
under `frontmatter.facets`. MndSite uses authored facet values and related references.
It also collects outbound Markdown links to build the Related lists. [Configuration](/configuration#frontmatter)

## Components

At widths below 1280px, the **Page contents** icon beside the title opens the inline
panel. Press Escape from within the panel to close it and return focus to the button.
The desktop sidebar and inline panel use the same settings.

A search result can link to a heading in a reading card, and the matching card
opens with its parent if needed. Use **Pages** to filter by label across the site.
[Components](/features/components)

## Metrics

`metrics.word_count` is computed from page body text during ingest.
`metrics.reading_time` comes from a positive numeric frontmatter value and is rounded
to minutes. The static metadata is available at `site-meta.json` under the site base path.
[Metadata Contract](/specifications/metadata)
