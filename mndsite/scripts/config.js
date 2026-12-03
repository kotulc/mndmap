/**
 * YAML config loader for the mndsite CLI.
 * Reads mndsite.yaml, validates it, applies defaults, and generates site.config.js so
 * Next.js and Nextra can consume the config at build time.
 */
const fs   = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const { DEFAULT_THEME, resolve_theme } = require('./theme')


const DEFAULT_CONFIG_PATH = path.join(__dirname, '..', 'mndsite.yaml')

const DISPLAY_ELEMENTS = {
  header:   ['date', 'reading_time', 'facets'],
  toc:      ['description', 'sections', 'related'],
  navbar:   ['browse', 'feed', 'github', 'theme'],
}

const FACET_COLORS = { blue: 210, violet: 265, amber: 35, rose: 340, green: 150, teal: 190 }
const COLOR_ORDER = Object.keys(FACET_COLORS)
const FACET_SORTS = ['alpha', 'date']

const UNSET_TOKENS = new Set(['', 'none', 'auto', 'default'])

const FACET_DEFAULTS = {
  categories: { key: ['categories'], label: 'Category', color: 'blue' },
  tags:       { key: ['tags'],       label: 'Tag',      color: 'violet' },
  status:     { key: ['status'],     label: 'Status',     color: 'amber' },
}

const DEFAULTS = {
  icon:           'none',
  description:    'none',
  repo_url:       'none',
  feed_url:       'none',
  rss:            false,
  expandable_feed: false,
  homepage_feed:  false,
  landing_page:   'none',
  footer:         'default',
  theme:          { default: DEFAULT_THEME, color: 'default', typeset: 'sans', navbar: 'none', footer: 'none' },
  display: {
    crumbs: true,
    header: ['date', 'reading_time', 'facets'],
    toc:    ['description', 'sections', 'related'],
    navbar: ['browse', 'feed', 'github', 'theme'],
  },
  nav_order:      {},
  frontmatter: {
    title:        'title',
    description:  ['description', 'desc'],
    date:         'date',
    reading_time: 'reading_time',
    related:      'related',
    facets:         FACET_DEFAULTS,
  },
  content:        './docs',
  output:         './dist',
  components:     'none',
  assets:         'none',
}


function unset(value) {
  return value == null || UNSET_TOKENS.has(String(value).trim().toLowerCase())
}


function optional(value) {
  return unset(value) ? '' : String(value).trim()
}


function resolve_landing_page(raw) {
  const route = optional(raw)
  if (!route || route === '/') return ''
  const normalized = route.replace(/\/$/, '')
  if (typeof raw !== 'string' || !/^\/(?:[\p{L}\p{N}_.~-]+\/)*[\p{L}\p{N}_.~-]+$/u.test(normalized) ||
      normalized.split('/').some(part => part === '.' || part === '..')) {
    throw new Error("mndsite.yaml: 'landing_page' must be a site path such as /about/")
  }
  return normalized
}


function resolve_rss(raw) {
  if (raw == null || raw === false) return null
  try {
    const url = new URL(raw.site_url)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error()
    }
    url.pathname = url.pathname.replace(/\/+$/, '') + '/'
    return { site_url: url.href }
  } catch {
    throw new Error("mndsite.yaml: 'rss.site_url' must be the absolute public HTTP(S) site URL")
  }
}

function resolve_feed(raw, section, expandable) {
  if (raw == null) {
    // Older configs express a single-section feed with these two settings.
    if (typeof expandable !== 'boolean') {
      throw new Error("mndsite.yaml: 'expandable_feed' must be true or false")
    }
    if (expandable && !/^\/?[\w-]+(?:\/[\w-]+)*\/?$/.test(section)) {
      throw new Error("mndsite.yaml: 'expandable_feed' requires a 'feed_url' section")
    }
    if (!section) return null
    const directory = section.replace(/^\/+|\/+$/g, '')
    if (directory && !/^[\w-]+(?:\/[\w-]+)*$/.test(directory)) {
      throw new Error("mndsite.yaml: 'feed_url' must be a site section")
    }
    return { path: '/' + directory, include: [directory ? directory + '/' : './'], cards: expandable }
  }
  if (typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.include)) {
    throw new Error("mndsite.yaml: 'feed.include' must be a list of content-relative paths")
  }
  const route = typeof raw.path === 'string' ? raw.path.trim().replace(/^\/+|\/+$/g, '') : ''
  if (raw.path != null && (!route || !/^[\w-]+(?:\/[\w-]+)*$/.test(route))) {
    throw new Error("mndsite.yaml: 'feed.path' must be a site path such as /feed/")
  }
  const include = raw.include.map(value => {
    const entry = typeof value === 'string' ? value.trim() : ''
    if (entry === '.' || entry === './') return './'
    const relative = entry.replace(/^\.\//, '').replace(/\/$/, '')
    if (/[\\:\0]/.test(relative) || relative.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new Error("mndsite.yaml: 'feed.include' must contain paths relative to content")
    }
    return entry.endsWith('/') || !/\.mdx?$/i.test(relative) ? relative + '/' : relative
  })
  return { path: route ? '/' + route : '', include: [...new Set(include)], cards: !!route }
}


function label_for(name) {
  return name.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}


function resolve_hue(name, color, index) {
  if (unset(color)) return FACET_COLORS[COLOR_ORDER[index % COLOR_ORDER.length]]
  if (FACET_COLORS[color] != null) return FACET_COLORS[color]
  const hue = Number(color)
  if (Number.isFinite(hue) && hue >= 0 && hue < 360) return hue
  throw new Error(
    `mndsite.yaml: unknown color '${color}' on ${name} — use ${COLOR_ORDER.join(', ')} or a hue 0-359`
  )
}


function as_bool(name, value, fallback = false) {
  if (value == null || value === '') return fallback
  if (typeof value === 'boolean') return value
  throw new Error(`mndsite.yaml: ${name} must be true or false`)
}


function resolve_support(raw) {
  if (raw == null || raw === false) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error("mndsite.yaml: 'support' must be a mapping or false")
  }
  const enabled = as_bool('support.enabled', raw.enabled, true)
  if (!enabled) return null

  const url = resolve_link_url(raw.url)
  if (!url) throw new Error("mndsite.yaml: 'support.url' must be an HTTP(S) URL or a site-relative path starting with /")
  if (raw.title != null && typeof raw.title !== 'string') {
    throw new Error("mndsite.yaml: 'support.title' must be text")
  }
  return { url, title: raw.title?.trim() || 'Support' }
}


function resolve_link_url(raw) {
  const url = typeof raw === 'string' ? raw.trim() : ''
  if (/^\/(?!\/)[^\\\s]*$/.test(url)) return url
  if (/^https?:\/\/[^\\\s]+$/i.test(url)) {
    try { return new URL(url).href }
    catch { return '' }
  }
  return ''
}


function resolve_related_links(raw) {
  if (raw == null) return []
  if (!Array.isArray(raw)) throw new Error("mndsite.yaml: 'related_links' must be a list of title and url entries")
  return raw.map((link, index) => {
    const name = typeof link?.title === 'string' ? link.title.trim() : ''
    const href = resolve_link_url(link?.url)
    if (!name || !href) {
      throw new Error(`mndsite.yaml: 'related_links[${index}]' requires a title and an HTTP(S) URL or site-relative path starting with /`)
    }
    return { name, href }
  })
}


function normalize_key_list(key, path_label) {
  if (key == null || key === '') throw new Error(`mndsite.yaml: ${path_label} requires a 'key'`)
  const list = Array.isArray(key) ? key : [key]
  if (!list.length) throw new Error(`mndsite.yaml: ${path_label}.key must be a non-empty list`)
  return list.map(v => String(v).trim())
}


function resolve_facet(name, spec, index) {
  const cfg = { ...spec }
  if (cfg.field != null && cfg.field !== '') {
    throw new Error(`mndsite.yaml: frontmatter.facets.${name}.field was renamed to 'key'`)
  }
  cfg.key = normalize_key_list(cfg.key, `frontmatter.facets.${name}`)
  cfg.label = cfg.label || label_for(name)
  cfg.sort  = cfg.sort === 'semver' ? 'alpha' : cfg.sort || 'alpha'
  cfg.hue   = resolve_hue(`frontmatter.facets.${name}`, cfg.color, index)

  if (!FACET_SORTS.includes(cfg.sort)) {
    throw new Error(
      `mndsite.yaml: unknown frontmatter.facets.${name}.sort '${cfg.sort}' — use ${FACET_SORTS.join(', ')}`
    )
  }
  for (const legacy of ['index', 'inherit', 'history', 'default', 'group_by', 'values', 'field']) {
    if (legacy === 'field') continue
    if (cfg[legacy] != null && cfg[legacy] !== '') {
      throw new Error(
        `mndsite.yaml: frontmatter.facets.${name}.${legacy} is not supported`
      )
    }
  }
  return cfg
}


function resolve_facets(raw) {
  const entries = Object.entries(raw || FACET_DEFAULTS)
  return Object.fromEntries(entries.map(([name, spec], i) => [name, resolve_facet(name, spec || {}, i)]))
}


function header_field_keys(facets) {
  const keys = []
  const add = key => { if (key && !keys.includes(key)) keys.push(key) }
  for (const spec of Object.values(facets || {})) {
    for (const key of spec.key) add(key)
  }
  return keys
}


function resolve_crumbs(value) {
  if (value == null) return DEFAULTS.display.crumbs
  if (typeof value === 'boolean') return value
  if (Array.isArray(value)) {
    throw new Error(`mndsite.yaml: display.crumbs must be true or false — lists are no longer supported`)
  }
  return as_bool('display.crumbs', value, DEFAULTS.display.crumbs)
}


function resolve_display(raw, facets) {
  const raw_display = { ...raw }
  delete raw_display.sidebar
  if (raw_display.contents != null) {
    throw new Error(
      "mndsite.yaml: display.contents is no longer supported — configure the right sidebar with display.toc only"
    )
  }
  for (const list of Object.keys(raw_display)) {
    if (list === 'crumbs') continue
    if (!DISPLAY_ELEMENTS[list]) {
      throw new Error(
        `mndsite.yaml: unknown display list '${list}' — use ${Object.keys(DISPLAY_ELEMENTS).join(', ')}`
      )
    }
  }

  const cfg = { ...DEFAULTS.display, ...raw_display }
  cfg.crumbs = resolve_crumbs(raw_display.crumbs)
  if (!Array.isArray(cfg.toc)) throw new Error(`mndsite.yaml: display.toc must be a list`)
  cfg.toc = cfg.toc.filter(item => item !== 'edit')

  const field_keys = header_field_keys(facets)

  for (const [list, allowed] of Object.entries(DISPLAY_ELEMENTS)) {
    const items = cfg[list]
    if (!Array.isArray(items)) throw new Error(`mndsite.yaml: display.${list} must be a list`)

    const valid = list === 'header'
      ? [...allowed, ...Object.keys(facets), ...field_keys]
      : allowed
    for (const item of items) {
      if (!valid.includes(item)) {
        throw new Error(`mndsite.yaml: unknown display.${list} element '${item}' — use ${valid.join(', ')}`)
      }
    }
  }
  return cfg
}


function resolve_frontmatter(raw) {
  const raw_fm = raw || {}
  const facets = resolve_facets({ ...FACET_DEFAULTS, ...(raw_fm.facets || {}) })
  const cfg = { ...DEFAULTS.frontmatter, ...raw_fm }
  delete cfg.facets
  delete cfg.groups

  const mappings = Object.fromEntries(Object.entries(cfg).map(([name, key]) =>
    [name, Array.isArray(key) ? key : (unset(key) ? null : String(key))]
  ))
  mappings.facets = facets
  return mappings
}


function load_config(yaml_path, { content, output } = {}) {
  const abs  = path.resolve(yaml_path)
  const dir  = path.dirname(abs)
  const raw  = yaml.load(fs.readFileSync(abs, 'utf8'))
  const cfg  = { ...DEFAULTS, ...raw }

  if (!cfg.title) throw new Error(`mndsite.yaml: 'title' is required`)
  if (raw && raw.fields != null) {
    throw new Error(`mndsite.yaml: 'fields' was renamed to 'frontmatter'`)
  }
  if (raw && raw.facets != null) {
    throw new Error(`mndsite.yaml: top-level 'facets' belongs under frontmatter.facets`)
  }
  if (raw && raw.groups != null) {
    throw new Error(`mndsite.yaml: 'groups' was retired; use frontmatter.facets`)
  }

  for (const key of ['description', 'repo_url', 'feed_url', 'footer', 'components', 'assets']) {
    cfg[key] = optional(cfg[key])
  }
  const icon = optional(cfg.icon)
  cfg.icon = icon ? '/' + icon.replace(/^\/+/, '') : ''
  cfg.landing_page = resolve_landing_page(cfg.landing_page)
  cfg.rss = resolve_rss(raw.rss)
  cfg.support = resolve_support(raw.support)
  cfg.related_links = resolve_related_links(raw.related_links)
  delete cfg.edit
  cfg.drafts = raw.drafts ?? []
  if (!Array.isArray(cfg.drafts) || cfg.drafts.some(file => typeof file !== 'string' || /[\\:\0]/.test(file) ||
    file.split('/').some(part => !part || part === '.' || part === '..') || !/\.mdx?$/i.test(file))) {
    throw new Error("mndsite.yaml: 'drafts' must be a list of repository-relative Markdown paths")
  }
  cfg.feed = resolve_feed(raw.feed, cfg.feed_url, cfg.expandable_feed)
  if (cfg.homepage_feed !== true && cfg.homepage_feed !== false) {
    throw new Error("mndsite.yaml: 'homepage_feed' must be true or false")
  }
  const readingCards = raw.reading_cards
  if (readingCards != null && readingCards !== false &&
    (typeof readingCards !== 'object' || ![2, 3].includes(readingCards.max_depth))) {
    throw new Error("mndsite.yaml: 'reading_cards.max_depth' must be 2 or 3")
  }

  const theme = { ...DEFAULTS.theme, ...(raw.theme || {}) }
  theme.navbar = optional(theme.navbar)
  theme.footer = optional(theme.footer)

  cfg.theme       = resolve_theme(theme)
  // Older sites can keep displaying explicitly authored edition labels as a normal facet.
  const fm = { ...raw.frontmatter, facets: { ...raw.frontmatter?.facets } }
  if (raw.versioning && typeof raw.versioning === 'object') {
    const { label, color } = raw.versioning
    const key = optional(raw.versioning.key) || 'version'
    if (!Object.hasOwn(fm.facets, key)) fm.facets[key] = { key, label: label || label_for(key), color }
  }
  delete cfg.versioning
  cfg.frontmatter = resolve_frontmatter(fm)
  cfg.display = resolve_display(raw.display, cfg.frontmatter.facets)
  if (raw.display?.navbar && raw.display.sidebar && !cfg.display.navbar.includes('browse')) {
    cfg.display.navbar = ['browse', ...cfg.display.navbar]
  }
  cfg.dir         = dir

  cfg.content = path.resolve(dir, cfg.content)
  cfg.output  = path.resolve(dir, cfg.output)
  if (cfg.components) cfg.components = path.resolve(dir, cfg.components)
  if (cfg.assets)     cfg.assets     = path.resolve(dir, cfg.assets)
  if (content) cfg.content = path.resolve(content)
  if (output)  cfg.output  = path.resolve(output)

  return cfg
}


function write_site_config(config, dest_dir) {
  const dir  = dest_dir || path.join(__dirname, '..')
  const keys = [
    'title', 'icon', 'repo_url', 'feed', 'homepage_feed', 'landing_page', 'rss', 'description', 'footer', 'support',
    'theme', 'nav_order', 'frontmatter',
    'display', 'related_links',
    ...(config.reading_cards != null ? ['reading_cards'] : []),
  ]
  const values = Object.fromEntries(keys.map(k => [k, config[k]]))
  const body = Object.entries(values)
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
    .join(',\n')

  const file = path.join(dir, 'site.config.js')
  const source = `/** Generated by mndsite CLI — do not edit */\nmodule.exports = {\n${body},\n}\n`
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== source) fs.writeFileSync(file, source)
}


module.exports = {
  load_config, write_site_config, unset, DEFAULT_CONFIG_PATH, DEFAULTS, FACET_COLORS, FACET_DEFAULTS,
  header_field_keys,
}
