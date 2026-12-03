---
title: Getting Started
categories:
  - guide
tags:
  - setup
  - npm
  - configuration
readability: 85
complexity: 2
related:
  - title: Configuration
    url: /configuration
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.3
status: stable
---

# Getting Started

Build and preview the example site, then use the same command for your own
Markdown or MDX. This guide covers local development and the frontmatter that
controls page titles, labels, and publication.

## Prerequisites

- For a local build, check that `node --version` reports 18.17 or later and `npm --version` runs successfully.
- For a container build, see [Deployment](/features/deployment#container-build).

## Standalone workflow (mndsite only)

1. Run `npm ci` in the MndSite checkout. The repository already has a runnable `mndsite.yaml` for its docs.
2. For your own site, save the [starter YAML](/assets/starter.yaml) beside your content tree and set the title and paths.

   ```yaml
   title: My Site
   content: ./docs
   output: ./dist
   ```

3. Add Markdown or MDX under `content`. Folders become URL segments. Use `index.md`, `index.mdx`, or `home.md` for a section landing page, and write internal links to the final page routes.
4. From the renderer checkout, build using your config.

   ```bash
   node scripts/cli.js build --config /path/to/mndsite.yaml
   ```

Paths in YAML are relative to that config. Serve the export with `npm run preview`
when the output is the checkout's `dist/`, or point a static file server at the
configured output. For a hosted subpath, see [deployment settings](/features/deployment#host-the-export).


## Local development workflow

Run `npm run ingest` before `npm run dev` on a fresh checkout. Use a second terminal
for `npm run watch` if you want saved edits to trigger ingest. For a site outside this
checkout, run `npm run watch -- --config /path/to/mndsite.yaml` to ingest and watch it,
then start `npm run dev` once the first ingest succeeds.

The watcher reads the configured content, asset, and component directories, the
YAML config, and the adjacent `feeds.yaml`. The CLI builds a production export when
you are ready to preview it or run the export smoke tests.

## Frontmatter fields

Start with a title and add what the page needs. This example uses the default mappings.

```yaml
---
title: My Page
date: 2026-01-15
description: A summary for the sidebar and card previews.
categories: [tutorial]
tags: [markdown]
reading_time: 4
related:
  - title: Configuration
    url: /configuration
---
```

The renderer uses the mapped title for navigation and page metadata. Untitled
pages use a filename-based fallback, directory landing pages use the directory
name, and the root index uses the site title. Use a valid date to include a page
in a configured post feed. See [Configuration](/configuration#frontmatter) for
custom field mappings and [Reading cards](/configuration#reading-cards) for section previews.
