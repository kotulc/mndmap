---
title: Content Pipeline
categories:
  - features
tags:
  - ingest
  - routing
readability: 72
steps: 7
related:
  - title: Metadata Display
    url: /features/metadata
  - title: Getting Started
    url: /getting-started
  - title: Configuration
    url: /configuration
version: 0.3
status: stable
reading_cards:
  pipeline-workflow: Follow a Markdown tree through MndSite's static export.
  running-ingest: Run ingest against the default docs directory or build from a project config.
  what-ingest-does: See how ingest mirrors pages, copies assets, and generates navigation and metadata.
  source-layout-rules: Lay out Markdown and assets so the generated routes follow your directory tree.
  cross-project-contract: See how the build tests verify the content contract.
---

# Content Pipeline

MndSite mirrors a publication-ready Markdown or MDX tree into the generated pages, collects
metadata for the renderer, and produces static files. The folder structure and supplied frontmatter define the published site.

## Pipeline workflow [#pipeline-workflow]

```text
Markdown / MDX and assets + mndsite.yaml → ingest → static export
```

### Content preparation

Organize files in the order and folders you want to publish. Supply frontmatter
and point internal links at their final routes. Put shared assets under
`_assets/` at the content root. [Getting Started](/getting-started)

### mndsite owns

MndSite adapts Markdown to MDX, preserves the supplied folder structure, and derives
navigation from the tree and `nav_order`. It presents author-supplied frontmatter,
builds a text search index, and writes optional feeds from published content.
Page organization, labels, and link destinations come from the supplied content.

## Running ingest [#running-ingest]

Direct ingest reads the checkout's `mndsite.yaml`. Without that YAML, direct ingest
can use the generated `site.config.js` and the default `docs/` directory.

```bash
npm run ingest
npm run ingest -- path/to/prepared
```

The CLI loads an explicit config and runs ingest before the production export. Use
the same entry point for local builds, containers, or CI.

```bash
node scripts/cli.js build --config mndsite.yaml
```

## What ingest does [#what-ingest-does]

1. **Mirrors pages.** Markdown becomes MDX and existing MDX is kept. Files named `home` or `index` become the directory's `index.mdx`. The renderer adapts the emitted title where needed and carries other frontmatter through for MDX and components.
2. **Copies assets.** The content-root `_assets/` tree becomes `public/_assets/`. Supported relative Markdown references to that tree are rewritten. SVG images get a base-path-aware image tag, and inline SVG braces are escaped for MDX. Legacy `images/` folders are copied to `public/images/<relative-path>/` and adjacent Markdown image paths are rewritten.
3. **Generates navigation and routes.** Per-directory `_meta.json` files pin `nav_order` slugs first, then sort remaining siblings alphabetically. Generated directory redirects, the configured landing page, and the Pages and Feed listings follow their respective settings.
4. **Builds indexes and subscriptions.** `site-meta.json` contains page information for browsing and display. `search-index.json` contains searchable prose and reading-card anchors. A configured Feed page uses `post-feed.json`. Subscription settings can add `rss.xml`, `feed.json`, and `feeds.opml`.
5. **Syncs extensions.** Configure `components` or `assets` to copy them to `components/custom/` or `public/assets/`.

## Source layout rules [#source-layout-rules]

- The configured content directory is the route root. An authored index takes precedence over the default directory redirect. A site using `landing_page` must leave the root index to the renderer.
- Use URL links for files served from `_assets/`. MDX module imports resolve through the module graph. Ingest warns on imports from `_assets/` and on remaining Markdown links ending in `.md` or `.mdx`.
- Paths listed under `drafts` are excluded from published pages and indexes. Keep draft-only assets outside published asset directories because asset trees are copied independently.
- Reading cards retain compiled heading anchors. Supply short previews in the page's `reading_cards` map when useful. [Reading cards](/configuration#reading-cards)

## Prepared content contract [#cross-project-contract]

The input is an ordinary Markdown or MDX directory with optional `_assets/` and
a site config. Build tests verify nested route preservation, asset copying,
navigation order, and metadata from supplied frontmatter.
