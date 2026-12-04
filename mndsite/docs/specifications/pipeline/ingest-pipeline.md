---
title: Ingest Pipeline
categories:
  - spec
version: 0.3
status: stable
---

# Ingest Pipeline

The ingest pipeline (`scripts/ingest.js`) mirrors a publication-ready source directory of Markdown/MDX into the generated `pages/` tree, copies assets, and writes renderer metadata to `public/site-meta.json`.

The supplied tree defines organization and route intent. Authors and upstream tools prepare content and metadata. Ingest adapts it for the static renderer.

## Requirements

1. REQ-1: `.md` files are renamed to `.mdx`; files named `home` or `index` in either extension become `index.mdx`
2. REQ-2: `.mdx` source files are mirrored with slug preserved
3. REQ-3: Sort order: `nav_order[dir]` slug array pins listed slugs first in declared order; remaining pages sort alphabetically by slug
4. REQ-4: The `index` slug is always placed first in a directory listing
5. REQ-5: Content-root `_assets/` is copied to `public/_assets/` with path rewriting for static export
6. REQ-6: Legacy `images/` subtrees are copied to `public/images/<rel>/` with markdown path rewriting
7. REQ-7: `public/site-meta.json` carries a flat page list, the Pages route, and optional reading-order and recent-post fields
8. REQ-8: `extract_content()` strips frontmatter, imports, and leading H1 for utilities; imports inside code fences are preserved
9. REQ-9: Inline SVG blocks are preserved with MDX-safe brace escaping
10. REQ-10: The emitted page keeps supplied frontmatter and takes the resolved title when it differs. The renderer derives `site-meta.json` separately.
11. REQ-11: `_assets/` SVG images render through an `<img>` whose source resolves `BASE_PATH` at build time
12. REQ-12: Ingest warns on Markdown extension links and `_assets/` module imports.
13. REQ-13: Draft paths are omitted from pages and discovery. Ingest produces text search data from published pages and optional feeds from the configured selection.

## Test Cases

`tests/build/ingest.test.js`

- `test_sort_alpha` — pages without nav_order sort alphabetically (REQ-3)
- `test_sort_index_always_first` — index slug precedes all others (REQ-4)
- `test_sort_array_pins_listed_slugs_first` — slug array pins listed pages in declared order (REQ-3)
- `test_extract_strips_frontmatter` — frontmatter block removed from content (REQ-8)
- `test_extract_strips_leading_h1` — leading H1 removed (REQ-8)
- `test_extract_strips_top_level_imports` — top-level imports removed (REQ-8)
- `test_site_meta_page_fields` — page record shape from frontmatter (REQ-7)
- `test_pages_preserve_frontmatter` — output MDX retains supplied frontmatter (REQ-10)

The prepared-content fixture exercises these additional cases.

- `preserves nested folder structure` — route tree matches the supplied content (REQ-2)
- `copies _assets to public/_assets` — asset handoff (REQ-5)
- `preserves supplied frontmatter on emitted pages` — unknown fields survive (REQ-10)
- `emits no extension links` — upstream supplies final routes (REQ-12)
- `rewrites _assets svg to a base-path aware image` — asset image source (REQ-11)
- `derives metadata from frontmatter only` — fixture metadata uses supplied values (REQ-7)

`tests/build/rss.test.js` covers draft exclusions, feed selection, and generated subscription files (REQ-13).
