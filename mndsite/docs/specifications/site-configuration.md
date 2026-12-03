---
title: Site Configuration
categories:
  - spec
version: 0.3
status: stable
---

# Site Configuration

This specification documents how the renderer resolves site settings, including
which values come from YAML, which the CLI can override, and how older configs
are handled.

Author site settings in `mndsite.yaml`. Supply a prepared Markdown or MDX tree
through `content`, or override it with the CLI. Upstream tools can supply a
compatible YAML file and `nav_order`. [Configuration reference](/configuration#fields)

## Requirements

1. A title-only YAML resolves to the documented defaults, with `./docs` input and `./dist` output.
2. Relative YAML paths resolve beside the config file. Relative CLI overrides resolve from the working directory.
3. Ingest consumes the resolved config. The entry points generate `site.config.js` for the renderer after successful ingest.
4. The sidebar respects the declared `nav_order`. Generated URLs respect the production `BASE_PATH`.
5. `feed` takes precedence over legacy feed settings. Feed permalinks use the absolute `rss.site_url`.

## Compatibility

| Settings | Current behavior |
|---|---|
| `fields`, top-level `facets` or `groups` | Load errors with guidance to use `frontmatter` and `frontmatter.facets` |
| `frontmatter.groups`, `display.sidebar` | Left-sidebar grouping is retired. Browse handles labels. |
| `versioning` | May supply an ordinary facet for authored version values |
| `display.contents`, `display.title_row`, `display.info` | Display list errors. Use `display.toc`. |
| `meta`, `flatten`, `toc`, `reading_time`, `theme_toggle`, `limits` | Retired top-level settings are ignored. |
| `feed_url`, `expandable_feed` | Compatibility input when `feed` is omitted |

## Test Cases

- `tests/build/config.test.js` covers defaults, validation, path resolution, and generated config.
- `tests/build/ingest.test.js` covers sidebar order and generated routes.
- `tests/build/rss.test.js` covers feed precedence, selection, and public URLs.
