---
title: Navtree Naming
categories:
  - spec
version: 0.3
status: stable
---

# Navtree Naming

This specification explains how MndSite names and orders pages and folders in
the sidebar. It covers authored titles and index files, filename fallbacks, and
the redirects generated for folders without a landing page. Ingest records the
labels and ordering in each directory’s `_meta.json`.

## Requirements

1. REQ-1: A page's navtree label is its configured title frontmatter value when present; otherwise `slug_to_title(filename_stem)` (e.g., `my-page.md` → "My Page"). Page headings are never read — frontmatter is the only override
2. REQ-2: Files named `home` or `index`, in Markdown or MDX, produce `index.mdx`; without a frontmatter title they take the name of the directory they land, and the site title at the content root
3. REQ-3: A directory's navtree label is its index page's title; when no index page exists it falls back to `slug_to_title(directory_name)` — the same value REQ-2 gives an untitled index page
4. REQ-4: A directory with no index document usually gets a generated redirect to its first sorted child. The root may instead use the configured landing page or Pages cards.
5. REQ-5: A generated index is marked `display: hidden` in `_meta.json`, so it does not appear as a second nav entry beside the page it redirects to

## Test Cases

`tests/build/ingest.test.js`

- `test_nav_label_from_frontmatter_title` — frontmatter `title` is used as navtree label (REQ-1)
- `test_nav_label_fallback_slug_to_title` — label derived from filename stem when no frontmatter title (REQ-1)
- `test_pages_features_meta_follows_nav_order` verifies the emitted navigation order.
