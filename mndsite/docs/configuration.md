---
title: Configuration
categories:
  - reference
tags:
  - yaml-config
  - deployment
  - env-vars
readability: 78
related:
  - title: Getting Started
    url: /getting-started
  - title: Content Pipeline
    url: /features/content-pipeline
  - title: Deployment
    url: /features/deployment
version: 0.3
status: stable
---

# Configuration

Use `mndsite.yaml` to select the content you want to publish and control how readers
navigate, search, and subscribe to the site. This reference covers defaults, optional
features, and build-time overrides.

Save `mndsite.yaml` beside a publication-ready Markdown or MDX tree and point `content`
at that tree. Use `--content` at build time to select a different prepared directory.

Build, ingest, and watch resolve YAML settings the same way. After ingest succeeds, they generate `site.config.js` for the renderer.

Only `title` is required. Start with the [starter YAML](/assets/starter.yaml) and add settings as needed. The tables below show the defaults.

## Fields

### Site identity

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `title` | string | *(required)* | Site name used in the navbar and page titles |
| `description` | string | `none` | Site description and fallback for page SEO metadata |
| `icon` | string | `none` | Site-relative image path for the navbar mark and browser favicon, such as `/assets/mnd.svg` |
| `repo_url` | string | `none` | Repository link in the navbar. Use `none` to hide it. |

### Build input and output

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `content` | path | `./docs` | Markdown and MDX source directory, resolved relative to the YAML file |
| `output` | path | `./dist` | Static export directory, resolved relative to the YAML file |
| `drafts` | list | `[]` | Markdown or MDX files to omit from publication, relative to the YAML file's directory |

### Navigation and discovery

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `nav_order` | object | `{}` | [Sibling order](#nav-ordering) per directory |
| `landing_page` | string | `none` | Site path to open from `/`, such as `/about/` |
| `homepage_feed` | boolean | `false` | Show all published pages as cards, ordered by the sidebar by default. Cards appear on the homepage or on Browse when `landing_page` is set. |

### Updates and feeds

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `feed.path` | string | unset | Public route for the Feed page and its navbar link |
| `feed.include` | list | all dated content if `feed` is omitted | Files and directories to select, relative to `content`. Feed, RSS, and JSON Feed use the same selection. |
| `rss.site_url` | URL | unset | Absolute deployed site URL, including any subpath. Enables RSS, JSON Feed, and the optional OPML blogroll. |

### Page metadata and display

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `frontmatter` | object | see [Frontmatter](#frontmatter) and [Facets](#facets) | Frontmatter keys and facet definitions |
| `display.crumbs` | boolean | `true` | Breadcrumb trail above the page title |
| `display.header` | list | `[date, reading_time, facets]` | Metadata under the title, including facet and frontmatter key names |
| `display.toc` | list | `[description, sections, related]` | Right sidebar and responsive Page contents panel |
| `display.navbar` | list | `[browse, feed, github, theme]` | Navbar icons, left to right |
| `reading_cards` | object or `false` | per-page settings | Set a site-wide `max_depth` or disable [reading cards](#reading-cards) |

### Appearance and site-wide links

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `theme.default` | string | `"light"` | Theme for visitors without a saved selection |
| `theme.color` | string | `"default"` | Named accent palette — see [Theme](#theme) below |
| `theme.typeset` | string | `"sans"` | Named body font stack — see [Theme](#theme) below |
| `theme.navbar` | string | `none` | Navbar background: `primary` (theme tint), `background` (match page), or any CSS color |
| `theme.footer` | string | `none` | Footer background: `primary` (theme tint), `background` (match page), or any CSS color |
| `footer` | string | `default` | Custom footer credits text |
| `support` | object or `false` | off | Optional [support banner](#support-banner) at the bottom of the viewport |
| `related_links` | list | `[]` | Site-wide entries in the right sidebar's [Related Links](#related-links) section |

### Optional extensions

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `components` | path | `none` | Optional directory of custom components, mirrored into `components/custom/` each build |
| `assets` | path | `none` | Optional directory of static files mirrored into `public/assets/` each build |

## Example

```yaml
title: My Site
description: What my site is about
repo_url: https://code.example.org/my-repo

content: ./docs
output: ./dist
drafts:
  - docs/updates/work-in-progress.md

nav_order:
  "": [getting-started, configuration]

feed:
  path: /updates/
  include: [updates/, guides/release-notes.md]
rss:
  site_url: https://example.org/my-repo/

theme:
  color: emerald
  typeset: serif
```

## Contract version

import Since from '../components/custom/Since'

<Since v="0.3" />

The release's `MAJOR.MINOR` identifies the config contract. This guide describes the
current tree, including features listed in the changelog under **Unreleased**.
The loader ignores unknown top-level keys and gives migration errors for certain
older keys, including `fields`, top-level `facets`, and top-level `groups`.
See the [configuration specification](/specifications/site-configuration) for
compatibility rules.

## Theme

The `theme` block sets the starting mode, palette, typeface, and navbar and footer backgrounds.

**`theme.color`** sets the accent palette used for links, active nav items, chips, and
buttons in the standard Light and Dark modes. Available palettes:

`default` · `slate` · `gray` · `blue` · `indigo` · `violet` · `rose` · `orange` ·
`amber` · `emerald` · `teal` · `cyan`

The navbar theme button cycles through **Dark**, **Light**, **Modern**, and **Neo**. Set `theme.default` to `dark`, `light`, `modern`, or `neo` to choose the starting theme. The browser remembers a visitor's selection and uses it on later loads. Modern uses a blue canvas and keeps the site's configured typeset. Neo uses a green retro palette and a monospace font.

**`theme.typeset`** sets the body font from a curated system-font stack — zero network
requests.

| Typeset | Style |
|---------|-------|
| `sans` | System UI sans |
| `serif` | Charter / Sitka / Cambria / Georgia |
| `humanist` | Seravek / Ubuntu / Calibri |
| `geometric` | Avenir / Montserrat / Corbel |
| `mono` | System monospace |

**`theme.navbar`** and **`theme.footer`** override the navbar and footer backgrounds.

| Value | Effect |
|-------|--------|
| `none` | Built-in backgrounds (navbar white/dark; footer light gray / dark neutral) |
| `primary` | Soft tint from `theme.color` |
| `background` | Match the page background in the selected mode |
| CSS color | Applied as-is in every mode, e.g. `"#f8fafc"` |

```yaml
theme:
  default: modern
  color: emerald
  navbar: background
  footer: background
```

## Frontmatter

`frontmatter` maps the renderer's metadata fields to keys in your Markdown. The
nested `facets` block declares labels for Search and article chips. These are the default mappings:

```yaml
frontmatter:
  title: title
  description: [description, desc]   # a list tries each key in order
  date: date
  reading_time: reading_time
  related: related
  # title: none                      # disable: pages fall back to their slug
```

Setting a mapping to `none` disables it. With `title: none` no frontmatter key names the
page title, and every page falls back to a title derived from its filename — the nav label
and the browser `<title>` stay in step either way, so nothing goes unnamed in the tree.

Remapping `title` to another key relabels the page everywhere. Ingest writes the resolved
title to the emitted frontmatter and page metadata so the browser title, search results,
and navigation label agree.

## Facets

`frontmatter.facets` declares the dimensions used for chips and filters. Each facet
specification has a `key` and can set its label and color.

```yaml
frontmatter:
  facets:
    categories: { key: categories, label: Category, color: blue }
    tags:       { key: tags,       label: Tag,      color: violet }
    status:     { key: status,     label: Status,   color: amber }
```

| Key | Default | Purpose |
|---|---|---|
| `key` | *(required)* | Frontmatter key to read; a list folds several keys into one facet |
| `label` | facet name, title-cased | Chip tooltip and index heading |
| `color` | next palette entry | `blue`, `violet`, `amber`, `rose`, `green`, `teal`, or a hue `0-359` |

`categories`, `tags`, and `status` are always declared — naming one only overrides it.
Chip colors are generated from each facet's hue in both light and dark themes, so a
user-defined facet gets a coherent chip without any CSS.

Values come from frontmatter only, never from paths and never generated. A page missing a
facet's key simply has no value for it, and keeps its route either way.

## Pages

Set `landing_page: /about/` to redirect the site root to a published route. Use it
when the content tree has no authored `home` or `index` file at its root.

**Pages** shows published content in a compact list by default, usually at `/browse/`.
Enable `homepage_feed` to show cards in sidebar reading order, with optional date
sorting. The cards appear on `/` or move to Browse when `landing_page` is configured.
Each card opens its page and shows the description or an excerpt.

Use navbar search or an article label to open site-wide results. Search uses titles,
paths, descriptions, labels, headings, and page text. Results can open a matching
reading card directly. Include `browse` in `display.navbar` for a direct link to Pages.
Queries and filters are shareable, for example `/browse/?q=deployment` or
`/browse/?facet=status&tag=stable`.

Declare labels in `frontmatter.facets`. A facet can read several keys. The `tags` facet normalizes case and punctuation. Other facets retain their authored labels. For example:

```yaml
frontmatter:
  facets:
    tags: { key: [tags, keywords], label: Tags }
    topics: { key: topics, label: Topic, color: teal }
    edition: { key: edition, label: Edition }
```

If your content already uses `/browse/`, the generated listing uses `/browse-pages/` and its links update automatically. Older sidebar links with a recognized field and value open Pages with the corresponding label filter. Other former views open the page list.

The sidebar follows the content directory. Existing configurations can remove `frontmatter.groups` and `display.sidebar`. An old `versioning.key` is accepted as an ordinary facet for authored values. Builds no longer infer editions from Git or package metadata or export tagged snapshots. To keep historical pages online, include them in the content tree.

## Updates and subscriptions

Set `feed.path` to publish a Feed page. Set `feed.include` to a list of Markdown or
MDX files and directories relative to `content`. Use `./` to select the whole tree or
`[]` to select nothing. An authored page at `feed.path` can introduce the cards.
Feed and subscriptions share the same valid dated pages, newest first. Cards show
the description or an excerpt, date, and facet chips. The first `sources` entry can
supply the media type, and `site` sets the source label. [Feed selection](/specifications/pipeline/dir-feed)

Set `rss.site_url` to the complete public site URL, including any deployment subpath,
to generate `rss.xml` and `feed.json` and add autodiscovery for both. Omit
`feed.path` to make the navbar feed icon link straight to RSS. Omit the entire
`feed` block to select dated pages from across the site. Item IDs use the permanent
post URL. Older `feed_url` and `expandable_feed` settings are accepted when `feed` is omitted.

JSON Feed also carries the post body as `content_text`, tags, the first eligible
cited source as `external_url`, and supported direct audio or video files as
attachments. [JSON Feed 1.1](https://jsonfeed.org/version/1.1)

To publish recommended feeds, save a `feeds.yaml` beside `mndsite.yaml`.

```yaml
feeds:
  - name: Friend's notes
    url: https://friend.example/feed.xml
```

With `rss.site_url` enabled, valid absolute HTTP(S) entries become an OPML
blogroll at `feeds.opml`. A missing name defaults to the hostname. RSS links
to it through `source:blogroll` and JSON Feed through `_source.blogroll`. The
watcher rebuilds when `feeds.yaml` changes. Removing the list removes the blogroll
on the next build.

List unpublished files under `drafts` to omit them from pages, navigation, search,
and feeds. Paths start at the directory containing `mndsite.yaml`. A `drafts/`
directory beside that file is skipped if it is within the content tree. Keep
draft-only media outside published asset directories. The `status` facet is a
display label.


## Reading cards

Set a site-wide default in `mndsite.yaml`:

```yaml
reading_cards:
  max_depth: 2
```

Depth 2 folds each `##` section into a card. Depth 3 also folds `###` subsections inside
their parent card. The page introduction and the Pages and Feed listings stay visible.
The first section card starts open on every page with reading cards. The next card
in reading order carries a muted **[Continue reading]** hint. Use **Expand sections**
or **Collapse sections** to change all cards at once.
In page frontmatter, set `reading_cards_depth: 3` to try nested folding or
`reading_cards: false` to show the whole article.

Set `reading_cards: false` in `mndsite.yaml` to disable reading cards for every page,
including pages with a depth or summary map in their frontmatter. To enable cards only
on selected pages, omit the site-wide setting and give those pages a depth or summary map.

The optional `reading_cards` frontmatter map keys short previews by heading anchor.
Existing heading links work with generated or explicit anchors. Search opens the
matching card and its parent if needed.

## Support banner

Add a Support link in `mndsite.yaml`.

```yaml
support:
  enabled: true
  title: Support the project
  url: https://example.com/support
```

Use an HTTP(S) URL or a site-relative path such as `/support/`. The banner stays at the
bottom of the viewport and sits above the footer as it scrolls into view.
Set `title` to change the link text. It defaults to **Support**.
Set `enabled: false` to hide the banner while keeping its URL in the config. You can also
set `support: false` or omit the setting entirely.

## Related links

Add site-wide destinations to **Related Links** in `mndsite.yaml`.

```yaml
related_links:
  - title: Project guide
    url: /getting-started/
  - title: Community forum
    url: https://example.com/forum
```

Each entry needs a title and an HTTP(S) URL or a site-relative path starting with `/`.
The sidebar shows **Related Pages**, **Related Links**, and **Recent Posts** in that order
when they have content. With `related` in `display.toc`, internal article links and
frontmatter recommendations feed **Related Pages**, and external article links join
the configured destinations in **Related Links**.

## Display

The right sidebar shows up to three **Recent Posts** when the
site has a Feed page or RSS feed with published posts.

Each `display` list selects elements for its zone. Omit an item from a configured list to hide it, or use `[]` to disable all listed elements. Omitted lists use their defaults. Set `crumbs: false` to hide breadcrumbs.

```yaml
display:
  crumbs: true
  header: [date, reading_time, facets]
  toc: [description, sections, related]
  navbar: [browse, feed, github, theme]
```

| Zone | Elements | Component |
|------|----------|-----------|
| `crumbs` | `true` / `false` | `Breadcrumbs` — trail above the title |
| `header` | `date`, `reading_time`, `facets`, or any facet or frontmatter key name | `PageHeader` + `TagList` |
| `toc` | `description`, `sections`, `related` | `PageContents` in the right sidebar |
| `navbar` | `browse`, `theme`, `feed`, `github` | `ThemeToggle`, `FeedLink`, `GitHubLink` |

When `display.toc` includes `sections`, **Page sections** is the first block in the right sidebar. The renderer handles heading links and scroll highlighting. The description and other sidebar sections follow. When `sections` is omitted, `PageContents` renders the rest of the sidebar.

Below 1280px, the **Page contents** icon beside the title opens a panel under the page header whenever there is sidebar content to show. It uses the same `display.toc` list and includes Related Links and Recent Posts when available.

Include `theme` in `display.navbar` to show the theme control.

`header` also accepts any facet name. Listing a facet there places its chips at that position — so `header: [date, status, tags]` shows status chips between the date and tag chips. The generic `facets` element expands to every declared facet not already named.

## Metadata and tagging

mndsite does **not** run local keyword extraction, embedding models, or related-page scoring.
During ingest it derives `public/site-meta.json` from supplied frontmatter and page content only:

- `facets` from the declared frontmatter fields
- `related` from frontmatter `related` entries
- `links` from markdown link targets in the page body
- `metrics.word_count` computed from body text
- `metrics.reading_time` from frontmatter when present

Optional page summary: set `desc` or `description` in frontmatter (mapped via `frontmatter.description`) — shown in the sidebar or Contents panel when `description` is listed in `display.toc`.

See the [Metadata Contract](/specifications/metadata) spec for the full schema.

## Nav ordering

Use `nav_order` to pin sibling order at any directory level. Slugs not listed sort alphabetically after the pinned entries.

Use content-relative directory keys to order siblings at any level.

```yaml
nav_order:
  "": [getting-started, configuration, features]
  features: [content-pipeline, metadata, deployment]
```

The key `""` refers to the content root. Other keys are content-relative directory
paths, such as `features` or `features/advanced`.

## BASE_PATH environment variable

If your site is served at a subpath such as `https://example.org/project/`, set
`BASE_PATH` in the build environment.

```bash
BASE_PATH=/project node scripts/cli.js build --config mndsite.yaml
```

The included deployment workflow reads `BASE_PATH` from a repository Actions variable
(Settings → Secrets and variables → Actions → Variables → `BASE_PATH`).
Leave `BASE_PATH` unset for a root-hosted local preview. [Deployment](/features/deployment#local-build)

## Deployment workflow variables

The deployment workflow reads these optional repository variables.
Set them under **Settings → Secrets and variables → Actions → Variables**.

| Variable | Default | Description |
|----------|---------|-------------|
| `CONTENT_SOURCE` | YAML `content` | Override the content directory with a path relative to the repo root |
| `BASE_PATH` | _(empty)_ | Subpath prefix for project pages repos (e.g. `/mndsite`) |

## CLI overrides

The `--content` and `--output` flags override the corresponding YAML fields at runtime:

```bash
node scripts/cli.js build --config mndsite.yaml \
  --content /path/to/prepared-content \
  --output /path/to/output
```

Relative CLI paths resolve from the current working directory. Relative YAML paths
resolve from the directory containing the config file.
