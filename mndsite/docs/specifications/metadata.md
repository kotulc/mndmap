---
title: Metadata Contract
categories:
  - spec
version: 0.3
status: stable
---

# Metadata Contract

This specification describes the static data that powers navigation, search,
reading-card links, and feed cards. It explains which values come from frontmatter
and which the renderer extracts from the page body.

`public/site-meta.json` contains a flat page list and the generated Pages route.
When page cards are enabled, it also carries `reading_order`. A site with a
configured post feed or subscriptions may include up to three `recent_posts`.
The page list is sorted by route. The reading order follows navigation.

Page records are derived from supplied frontmatter and content. Separate static
files carry searchable body text and post cards. [Renderer Architecture](/specifications/specification)

```json
{
  "browse": "/browse",
  "pages": [
    {
      "url": "/configuration",
      "name": "Configuration",
      "slug": "configuration",
      "published": "2026-01-15",
      "created": "2026-01-10",
      "desc": "Optional summary from frontmatter",
      "excerpt": "First available paragraph of the article.",
      "metrics": { "word_count": 1200, "reading_time": 6 },
      "links": ["/features/metadata"],
      "related": [
        { "name": "Getting Started", "url": "/getting-started" }
      ],
      "source": "configuration.md",
      "facets": {
        "categories": ["guide"],
        "tags": ["yaml", "markdown"]
      },
      "sections": [
        {
          "name": "Fields",
          "level": 2,
          "sections": []
        }
      ]
    }
  ]
}
```

## Facets

`facets` holds one entry per declared content dimension, keyed by source frontmatter field. There is no
fixed vocabulary — `mndsite.yaml` `frontmatter.facets` decides which frontmatter fields are read and what
each is called. Values keep their supplied shape: a list stays a list, a scalar stays a scalar.

| Rule | Behavior |
|-------|---------|
| Undeclared frontmatter field | Ignored — never appears in `facets` |
| Field absent from a page | Facet omitted for that page |
| Sections | Carry no facet values (no local section tagging) |

`source` is the ingested file's path relative to the content root, keeping its original
extension (`index.md`, not the emitted `index.mdx`). Feed selection uses this path to match configured files and directories.

Frontmatter:

```yaml
title: My Page
date: 2026-01-15
desc: Summary shown in Contents and feed previews
reading_time: 4
tags: [yaml, markdown]
categories: [guide]
related:
  - title: Configuration
    url: /configuration
```

## Links

`links` are outbound markdown link targets extracted from page content for the Related sidebar:

1. Fenced code blocks are ignored
2. Only markdown links `[text](href)` are collected
3. Fragment-only, `mailto:`, `tel:`, and `javascript:` are skipped
4. Internal paths keep the path only (`/page#section` → `/page`)
5. External `http(s)` URLs from intentional markdown links are kept

## Related

`related` comes from frontmatter only:

```yaml
related:
  - title: Other Page
    url: /other-page
  - /bare/url/string
```

Each usable entry becomes `{ name, url }`.

The UI combines resolved internal links and frontmatter recommendations in
**Related Pages**. External references and site-wide destinations appear in
**Related Links**.

## Metrics

| Field | Source |
|-------|--------|
| `metrics.word_count` | Computed from page body text at ingest |
| `metrics.reading_time` | frontmatter `reading_time` when present; omitted otherwise |

Supply reading time in frontmatter or upstream. MndSite rounds a positive numeric
value to minutes and derives `created` from the source file's modification date.

## Sections

`sections` mirror the heading tree extracted from page body text. Section records carry
`name`, `level`, and nested `sections`. `PageContents` uses them for the **Page sections**
list. The renderer also uses compiled MDX headings for anchor IDs.

## Search and feed indexes

- `search-index.json` maps routes to text or to `{ text, cards }` when reading sections are indexed. A card record contains `id`, `title`, `level`, `parents`, and `text`. A page with cards also has an array of its top-level `reading_cards` IDs in site metadata.
- `post-feed.json` carries the selected post cards when a public Feed page is configured. Subscription formats have separate outputs. [Feed selection](/specifications/pipeline/dir-feed)
