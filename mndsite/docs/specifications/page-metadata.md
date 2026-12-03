---
title: Page Metadata
categories:
  - spec
version: 0.3
status: stable
---

# Page Metadata

This specification defines what readers see around an article, including
breadcrumbs, titles and labels, section links, related content, and recent posts. It also
covers how reading cards preserve the heading links used by navigation and search.

Components render metadata from [site metadata](/specifications/metadata)
(`public/site-meta.json`), driven by `display` lists in `mndsite.yaml`:

- **`Breadcrumbs`** — `display.crumbs`
- **`PageHeader`** + **`TagList`** — `display.header`
- **`PageContents`** — `display.toc` (desktop sidebar and inline panel)

`theme.config.jsx` indexes metadata by route for SEO and `PageMeta`; `SectionContext`
(`_app.jsx`) shares the current page and its flattened section list with the components above.

## Requirements

1. REQ-1: `PageHeader` renders a formatted date when `date` is listed in `display.header` and `published` is present
2. REQ-2: `PageHeader` renders reading time when `reading_time` is listed in `display.header` and `metrics.reading_time` is present
3. REQ-3: A separator `·` appears only when both date and reading_time render
4. REQ-4: `PageHeader` returns nothing when neither field is configured or present
5. REQ-5: `TagList` renders each chip with class `chip-{facetName}` for declared facets; undeclared groups use `chip-custom`
6. REQ-6: `TagList` returns nothing when no chips are supplied
7. REQ-7: `PageMeta` (header line + chips) renders below the custom h1, before page content
8. REQ-8: `PageContents` skips empty blocks and uses `display.toc` for article metadata and headings.
9. REQ-9: `metrics.word_count` is always computed at ingest; `metrics.reading_time` only when present in frontmatter
10. REQ-10: Related merges resolved internal `links`, external http(s) links, and frontmatter `related`
11. REQ-11: Related Pages, Related Links, and Recent Posts render in that order when they have content. Related Links can contain both article references and site-wide destinations.
12. REQ-12: `Breadcrumbs` follows `display.crumbs`; `false` hides the trail
13. REQ-13: `SectionContext` exposes the current page and a depth-first flattened section list
14. REQ-14: Reading cards start with the first section open, mark the next card in order, and open a matching card when followed by its fragment link.

## Test Cases

- `tests/components/PageHeader.test.jsx` — REQ-1 – REQ-4
- `tests/components/TagList.test.jsx` — REQ-5, REQ-6
- `tests/components/PageContents.test.jsx` — REQ-8 – REQ-11
- `tests/components/Breadcrumbs.test.jsx` — REQ-12
- `tests/components/SectionContext.test.jsx` — REQ-13
- `tests/components/ReadingArticle.test.jsx` and `tests/build/smoke.test.js` cover card order, defaults, and anchor integration (REQ-14).
