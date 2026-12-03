---
title: Renderer Architecture
categories:
  - spec
version: 0.3
status: stable
---

# mndsite — Technical Specification

This overview follows a build from the prepared Markdown tree and YAML config
through ingest, static export, and deployment. It explains where
each stage runs and how the generated files support navigation, search, and feeds.

## Build contract

1. `scripts/config.js` resolves YAML defaults and validates settings. Command-line
   content and output overrides are relative to the working directory. YAML paths
   are relative to the file.
2. `scripts/ingest.js` prepares generated pages, navigation, public assets, metadata,
   search data, and optional feeds from the selected content.
3. The entry point writes generated `site.config.js` for the renderer. The CLI then
   builds the static files from the generated pages.
4. The caller deploys the configured output directory. The production `BASE_PATH`
   controls mounted site paths. Feed permalinks come from `rss.site_url`.

## Project Structure

| Path | Role |
|---|---|
| `mndsite.yaml` | Authored renderer settings |
| `scripts/` | Config resolution, ingest, indexes, subscriptions, and build/watch entry points |
| `pages/` | Generated MDX, navigation, and framework entry files |
| `public/` | Generated metadata, search, subscription outputs, and copied assets |
| `theme.config.jsx`, `components/` | Page layout and renderer UI |
| `styles/global.css`, `components/feed/feed.css` | Theme and card styles |
| `dist/` | Default static export from the repository config |

## Content and discovery

Page URLs follow the supplied directory tree. The title mapping, section indexes,
`nav_order`, and generated `_meta.json` files determine how the tree appears to
readers. Metadata and search use the supplied page content and frontmatter.
Supply diagrams, metadata, and final link destinations with the content. [Ingest Pipeline](/specifications/pipeline/ingest-pipeline)

Browse uses metadata and a static text index. Reading cards are produced by the
MDX compiler and preserve heading anchors so search results can open a section
directly. Feed cards and subscriptions share the selected dated pages.
[Metadata Contract](/specifications/metadata) · [Feed selection](/specifications/pipeline/dir-feed)

## Verification

The build tests cover config resolution, navigation, ingestion of prepared content, and subscription outputs. Component tests cover page presentation and
reading behavior. Build the standard docs site with the CLI before running
`npm test` to include the export smoke tests.

Earlier architecture proposals are kept in the [Archive](/archive). The
[current specifications](/specifications/format#current-specs) cover individual contracts.
