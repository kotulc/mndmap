---
title: Welcome
date: 2026-03-07
categories:
  - announcement
tags:
  - markdown
  - nextjs
  - static-site
readability: 88
complexity: 1
related:
  - title: Getting Started
    url: /getting-started
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.1
status: stable
---

# Introducing mndsite

This launch post uses its own source file to show how mndsite renders a Markdown
page with frontmatter, labels, and an image from the content tree. For the current
capabilities, see the [feature overview](/features).

![Rendered page preview](images/example.svg)

The date, category, and tag chips are supplied in frontmatter. Reading time also appears when you provide it.

## How it works

MndSite builds a static site from your Markdown tree and site configuration.

```text
Markdown and assets + mndsite.yaml → MndSite → static export
```

For standalone use, write markdown with frontmatter, run one build command, and get a fully built static site. The [content pipeline](/features/content-pipeline) handles mirroring, asset copying, navigation generation, and static export.

## Source structure

This post lives at `docs/updates/welcome.md` in the repository.
The pipeline mirrors it to `pages/updates/welcome.mdx`.

The image above (`images/example.svg`) is stored next to this file at
`docs/updates/images/example.svg`. The pipeline copies it to
`public/images/updates/example.svg` and rewrites the reference to an absolute path.

## Next steps

- Read the [Getting Started](/getting-started) guide
- Browse the [Features](/features) section
- Point mndsite at your own Markdown tree
