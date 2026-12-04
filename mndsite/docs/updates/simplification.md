---
version: 0.2
status: deprecated
---

# mndsite renderer simplification plan

This archived proposal explains how mndsite became the static rendering stage of
the Markdown publishing pipeline. It records which responsibilities moved upstream
and how the prepared content tree became the handoff between tools.

## Status and authority

This archived implementation plan records the split between content preparation
and static rendering. The [Content Pipeline](/features/content-pipeline),
[Renderer Architecture](/specifications/specification), and
[Configuration](/configuration) describe the current handoff and settings.

The examples and milestones below reflect the design at the time. See the
[Archive](/archive) for earlier proposals.

## Product contract

mndsite is a portable static site renderer for publication-ready Markdown and
MDX.

Its input is a prepared content directory.

```text
source Markdown/MDX
  -> content preparation
  -> enriched and organized Markdown/MDX
  -> mndsite
  -> static website
```

mndsite:

- reads a configured content directory;
- mirrors that document tree into its framework content tree;
- reads supplied frontmatter;
- derives renderer metadata required by the site;
- renders navigation, page metadata, feeds, and custom components;
- builds a static site; and
- remains usable as a container/CI build step.

mndsite does not:

- extract semantic keywords;
- run embedding models;
- generate tags or categories;
- score related pages;
- reorganize pages or folders; or
- rewrite content according to a second organization policy.

Raw Markdown remains technically acceptable when it already satisfies the
input contract, but enrichment and organization belong upstream.

## Content preparation boundary

The handoff is a directory of ordinary Markdown or MDX documents and assets.

Content preparation covers:

- source parsing and structural identity;
- file, folder, group, page, and section organization;
- destination-only segment overrides;
- output paths and sibling order;
- generated folder/group landing pages;
- internal link and MDX reference rewriting;
- local asset collection and rewriting;
- inline diagrams;
- optional metadata enrichment; and
- atomic destination replacement.

mndsite owns:

- Markdown and MDX rendering;
- static route rendering;
- navigation UI;
- metadata presentation;
- theme and custom components;
- feeds derived from supplied metadata;
- base-path handling;
- static export;
- container packaging; and
- deployment adapters and documentation.

## Input contract

### Directory structure

- The configured content root is the site route tree.
- `index.md` or `index.mdx` is the landing page for its directory.
- Every generated folder/group has an ordinary index document.
- mndsite does not flatten, regroup, or rename supplied paths.
- File-system routes must follow the supplied directory tree.

### Frontmatter

mndsite preserves and renders supplied frontmatter. Initial supported fields
include:

```yaml
title: Page title
description: Optional description
reading_time: 4
date: 2026-08-25
tags: [manual, tags]
categories: [manual, categories]
```

Rules:

- Existing manual metadata remains valid.
- Content preparation may fill missing `description` and `reading_time` but does not
  overwrite supplied values.
- Generated descriptions use the first non-heading prose paragraph, normalized
  and length-capped.
- Generated reading time uses plain-text words divided by 200, rounded up, with
  a minimum of one minute.
- Tags and categories are rendered but never synthesized by mndsite.
- Reading time is displayed only when supplied.
- Future metadata fields must arrive through frontmatter and be versioned before
  mndsite consumes them.
- Unknown frontmatter is preserved and made available to MDX/theme components.

### Content and assets

- Markdown and MDX content is treated as publication-ready.
- Supplied inline SVG is preserved.
- Diagram SVG appears after introductory prose and before child links or page
  sections; mndsite does not reposition it.
- A diagram’s graph data is not part of the handoff.
- Internal links and local asset references are not semantically redirected by
  mndsite.
- Ingest copies the content root's `_assets/` tree to the static output and
  keeps the relative asset paths.
- Static MDX imports supported by the build are preserved.
- mndsite may perform framework-required `.md` to `.mdx` adaptation, but that
  adaptation must not change document meaning, routes, headings, or metadata.

## Configuration contract

`mndsite.yaml` remains focused on rendering and deployment:

```yaml
title: My Site
description: ""
repo_url: ""

content: .
output: ./dist

nav_order: {}

theme_toggle: navbar
toc: true

theme:
  color: default
  typeset: sans
  navbar: ""
  footer: ""
```

Remove enrichment configuration:

```text
meta.max_keywords
meta.page_tags
meta.section_tags
meta.related_links
meta.min_relevance
```

Remove organization configuration that conflicts with prepared content:

```text
flatten
```

`nav_order` records the intended folder and sibling order. The renderer uses
that order for navigation.

The destination-root `mndsite.yaml` is produced with this precedence:

1. an explicitly configured template;
2. workspace-root `mndsite.yaml`;
3. mndsite defaults.

Keep the prepared `content` path and `nav_order` alongside the site’s identity,
theme, output, and deployment settings.

`BASE_PATH` remains an environment/build concern.

## Ingest contract

The simplified ingest step:

1. validates the configured content root;
2. clears generated framework content and static-asset targets;
3. recursively mirrors Markdown and MDX;
4. preserves frontmatter and body content;
5. copies `_assets/` and other explicitly supported static files;
6. generates framework navigation metadata from directory structure and
   `nav_order`;
7. extracts only the metadata required by renderer components;
8. creates framework-required redirect/index files only when the input
   contract explicitly permits it; and
9. returns deterministic diagnostics.

It must not call keyword extraction, embedding, tag grouping, or related-page
scoring.

Generated framework files remain internal build artifacts and are not part of
the prepared content tree.

## Metadata presentation

Renderer components may continue to show:

- page title and description;
- date and supplied reading time;
- tags and categories;
- outbound links;
- explicitly supplied related links;
- section information derived from headings; and
- feed entries derived from supplied date/category/tag metadata.

The internal `site-meta.json` file may remain as a renderer optimization, but:

- it is derived only from input documents and frontmatter;
- it is not an enrichment authority;
- it contains no locally generated semantic tags or similarity scores; and
- its schema is tested against representative prepared content.

Components must handle absent optional metadata without placeholder or broken
UI.

## Navigation

- Directory structure defines hierarchy.
- Generated `nav_order` maps define sibling order.
- `index` remains the directory landing route.
- Paths omitted from `nav_order` use deterministic slug ordering after listed
  entries.
- Generated landing pages appear as ordinary pages.
- Folder navigation labels come from landing-page title when present, then a
  deterministic slug-to-title fallback.

## CLI and containers

The supported build remains:

```sh
mndsite build --config mndsite.yaml
```

The CLI:

- validates configuration and input before deleting generated framework state;
- mirrors content;
- runs the static build;
- exits with the underlying failure status; and
- writes only to configured/generated mndsite targets.

The container image:

- contains no vendored embedding model;
- contains no transformer runtime required only for enrichment;
- accepts a mounted prepared content directory as `content`;
- writes the static site to `output`; and
- remains reproducible from a pinned image tag.

## Delivery stages

### M0 — Pin the cross-project contract

- pin a representative content fixture;
- document routes, anchors, `nav_order`, metadata, `_assets/`, MDX, and inline
  SVG;
- add a fixture contract test before deleting old behavior.

Exit: current mndsite can ingest the fixture far enough to expose every
incompatibility explicitly.

### M1 — Remove local semantic enrichment

- remove `scripts/tags.js`;
- remove keyword, group, and related-page generation from `scripts/meta.js` and
  `scripts/ingest.js`;
- remove the vendored model;
- remove enrichment config and tests;
- retain rendering of supplied tags and categories.

Exit: install and ingest require no model, transformer runtime, or semantic
scoring.

### M2 — Make ingest a faithful adapter

- preserve supplied frontmatter and Markdown/MDX bodies;
- mirror the route tree without flattening or regrouping;
- sort navigation from generated or user-supplied `nav_order`;
- copy `_assets/` faithfully;
- preserve inline SVG and supported static MDX imports;
- remove redundant link and image rewriting.

The built routes, headings, links, and assets match the content fixture.

### M3 — Adapt renderer metadata

- derive internal renderer metadata from supplied frontmatter;
- update PageHeader, TagList, PageContents, Breadcrumbs, and ContentsMenu integrations;
- make optional fields safe;
- remove assumptions that tags or related links always exist.

Exit: manual metadata renders correctly and documents with no enrichment render
without degraded layout.

### M4 — Simplify configuration and documentation

- remove `meta` and `flatten`; retain `nav_order` as the upstream navigation
  contract;
- update `README.md`, configuration docs, examples, container docs, and workflows;
- keep standalone raw-input behavior within the publication-ready contract.

Exit: documented configuration contains only rendering, content, output,
theme, and deployment concerns.

### M5 — Cross-project verification and release

- build the pinned fixture locally and in a container;
- verify pages, folders, `nav_order`, tags, categories, assets, MDX, feeds,
  inline diagrams, routes, and anchors;
- compare clean-checkout image size and build time after model removal;
- publish a pinned image that accepts the prepared content tree.

Exit: the static build succeeds on clean Linux and Windows
workflows and produces the expected static site.

## Test plan

### Unit

- config rejects removed enrichment and flattening keys with migration help;
- frontmatter parsing and preservation;
- deterministic `nav_order` sorting;
- folder title fallback;
- metadata extraction without generation;
- optional tag/category/related fields;
- `_assets/` path preservation;
- route and anchor parity.

### Integration

- ingest representative Markdown and MDX;
- preserve inline SVG;
- preserve prepared links;
- copy assets without a second path policy;
- build nested folders and generated landing pages;
- render with and without optional metadata;
- build under `BASE_PATH`;
- verify static export.

### Cross-project fixture

The shared fixture includes:

- non-default source and destination names;
- nested folders and generated groups;
- ordered sibling pages;
- moved sections and destination-only overrides;
- manual tags, categories, date, and description;
- Markdown links to moved pages and headings;
- images and non-image assets;
- static MDX imports;
- generated landing and opt-in page diagrams; and
- duplicate-title cases that prove route and anchor diagnostics occur upstream.

## Migration and compatibility

This is an intentional responsibility change:

- mndsite configurations using `meta` or `flatten` are rejected with migration
  guidance.
- callers supply the folder structure and frontmatter in the content tree.
- tags and related links come from the supplied frontmatter.
- no compatibility shim runs the old enrichment path.

The last image supporting local semantic enrichment remains pinned and
documented for users who need a transition period.

## Definition of done

mndsite simplification is complete when:

1. mndsite installs and builds without transformers or a vendored model.
2. It performs no automatic tagging, grouping, or related-page scoring.
3. It preserves the route tree, `nav_order`, content, frontmatter, links,
   assets, MDX, and inline diagrams supplied with the page.
4. Renderer components display supplied metadata and tolerate its absence.
5. Configuration contains no competing organization or enrichment policy.
6. The container image consumes a prepared content tree and produces the expected
   static site.
7. Shared cross-project fixtures pass on clean checkouts.
