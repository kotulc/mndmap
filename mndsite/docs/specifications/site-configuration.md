---
title: Site Configuration
categories:
  - spec
version: 0.3
status: stable
---

# Site Configuration

All site-level settings are authored in `mndsite.yaml`. In a mndmap workflow, mndmap emits this file at the destination root with precedence: mndmap template → workspace-root YAML → mndsite defaults.

At build time the CLI generates `site.config.js` from the YAML; both the ingest pipeline and Next.js/Nextra read from the generated file at their respective run times.

## Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `title` | string | — | Site name shown in browser tab and navbar logo |
| `description` | string | `''` | SEO meta description; per-page frontmatter overrides it |
| `repo_url` | string | `''` | GitHub repo URL; shows the navbar GitHub icon when non-empty |
| `feed.path` | string | unset | Public route for the Feed page |
| `landing_page` | string | `none` | Published route to open from the site root |
| `feed.include` | list | all dated content if `feed` is omitted | Content-relative Markdown files and directories shared by Feed and RSS |
| `rss.site_url` | URL | unset | Public site URL used for RSS discovery and post permalinks |
| `drafts` | list | `[]` | Repository-relative Markdown paths excluded from the build |
| `footer` | string | `''` | Custom footer credits text |
| `display` | object | see [Configuration](/configuration#display) | Which elements render, in which order |
| `frontmatter` | object | see [Configuration](/configuration#facets) | Frontmatter keys read, dimensions chipped, optional indexes |
| `theme` | object | see [Configuration](/configuration#theme) | Starting theme, accent palette, typeset, and navbar/footer backgrounds |
| `nav_order` | object | `{}` | Slug array to pin specific pages first; remaining pages sort alphabetically |
| `content` / `output` | path | `./docs` / `./dist` | Source and output directories, resolved relative to the YAML file |
| `components` / `assets` | path | `''` | Consumer component and static asset directories mirrored into the build |

### Removed fields

| Field | Status |
|-------|--------|
| `meta` | Rejected — move tagging to mndmap or frontmatter |
| `flatten` | Rejected — move directory organization to mndmap |
| `toc`, `reading_time` | Rejected — use `display.toc` / `display.header` |
| `theme_toggle` | Rejected — use `display.navbar`; the sidebar toggle is gone |
| `limits` | Rejected — content renders as supplied |
| `display.title_row`, `display.info`, `display.contents` | Rejected — use `display.toc` for the right sidebar |

Site sub-path deployment uses the `BASE_PATH` environment variable at build time
(handled by Next.js `basePath`), not a YAML field.

## Requirements

1. REQ-1: Generated URLs resolve correctly under a `BASE_PATH` sub-path (via Next.js router basePath)
2. REQ-2: When `repo_url` is empty, the GitHub icon is hidden from the navbar
3. REQ-3: The theme toggle appears in the navbar when `display.navbar` lists `theme`; Nextra's built-in sidebar toggle is never shown
4. REQ-4: `nav_order[dir]` slug array pins listed slugs first; remaining pages sort alphabetically by slug
5. REQ-5: Config files containing `meta` or `flatten` fail at load time with migration guidance

## Test Cases

REQ-4 is covered by `tests/build/ingest.test.js` (sort_entries suite).

REQ-5 is covered by `tests/build/config.test.js` (removed key rejection).

REQ-2, REQ-3 are verified manually:

- Set `repo_url: ''` → GitHub icon absent from navbar
- Remove `theme` from `display.navbar` → no theme toggle anywhere
