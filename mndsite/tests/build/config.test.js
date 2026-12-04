/**
 * Unit tests for YAML config loading, theme preset resolution, and
 * site.config.js generation. Imports directly from scripts/config and scripts/theme.
 */
const fs   = require('fs')
const os   = require('os')
const path = require('path')

const { load_config, write_site_config, DEFAULTS } = require('../../scripts/config')
const { COLOR_PRESETS, TYPESETS, resolve_theme } = require('../../scripts/theme')


let tmp
beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mndsite-config-')) })
afterEach(() => { fs.rmSync(tmp, { recursive: true, force: true }) })

function write_yaml(body) {
  const p = path.join(tmp, 'mndsite.yaml')
  fs.writeFileSync(p, body)
  return p
}


describe('load_config — theme resolution', () => {
  test('test_theme_defaults_applied', () => {
    const cfg = load_config(write_yaml('title: t'))
    expect(cfg.theme).toEqual({
      default: 'light', color: 'default', typeset: 'sans', navbar: '', footer: '',
      hue: { light: 212, dark: 204 }, saturation: 100, font_stack: '',
    })
  })

  test('test_theme_navbar_footer_passthrough', () => {
    const cfg = load_config(write_yaml('title: t\ntheme:\n  navbar: primary\n  footer: "#1e293b"'))
    expect(cfg.theme.navbar).toBe('primary')
    expect(cfg.theme.footer).toBe('#1e293b')
  })

  test('test_theme_partial_block_merges_defaults', () => {
    const cfg = load_config(write_yaml('title: t\ntheme:\n  color: teal'))
    expect(cfg.theme.color).toBe('teal')
    expect(cfg.theme.typeset).toBe('sans')
  })

  test('test_theme_invalid_color_throws', () => {
    const p = write_yaml('title: t\ntheme:\n  color: fuchsia')
    expect(() => load_config(p)).toThrow(/unknown theme\.color 'fuchsia'.*default, slate/)
  })

  test('rejects a theme default outside the toggle cycle', () => {
    const p = write_yaml('title: t\ntheme:\n  default: system')
    expect(() => load_config(p)).toThrow(/unknown theme\.default 'system'.*dark, light, modern, neo/)
  })

  test('test_theme_invalid_typeset_throws', () => {
    const p = write_yaml('title: t\ntheme:\n  typeset: comic')
    expect(() => load_config(p)).toThrow(/unknown theme\.typeset 'comic'.*sans, serif/)
  })
})


describe('load_config — default tokens', () => {
  // Every optional key names its default (none/auto/default); all resolve to '' downstream.
  const OPTIONAL = ['description', 'repo_url', 'feed_url', 'footer', 'components', 'assets']

  test('test_defaults_carry_no_empty_strings', () => {
    const blanks = Object.entries(DEFAULTS).filter(([k, v]) => (v === '' || v === null) && k !== 'versioning')
    expect(blanks).toEqual([])
  })

  test.each(OPTIONAL)('test_default_token_resolves_empty_%s', (key) => {
    expect(load_config(write_yaml('title: t'))[key]).toBe('')
  })

  test.each(OPTIONAL)('test_explicit_none_resolves_empty_%s', (key) => {
    expect(load_config(write_yaml(`title: t\n${key}: none\n`))[key]).toBe('')
  })

  test.each(OPTIONAL)('test_blank_reads_as_default_%s', (key) => {
    expect(load_config(write_yaml(`title: t\n${key}: ""\n`))[key]).toBe('')
  })

  test('test_set_values_survive_resolution', () => {
    const cfg = load_config(write_yaml('title: t\nfooter: Made here\nfeed_url: updates\n'))
    expect(cfg.footer).toBe('Made here')
    expect(cfg.feed_url).toBe('updates')
  })
})

test('normalizes the configured landing route and rejects off-site destinations', () => {
  expect(load_config(write_yaml('title: t\nlanding_page: /guide/start/')).landing_page).toBe('/guide/start')
  expect(() => load_config(write_yaml('title: t\nlanding_page: //example.com'))).toThrow(/landing_page.*site path/)
})

test('resolves YAML paths from the config directory and CLI overrides from the working directory', () => {
  const config_path = write_yaml('title: t\ncontent: notes\noutput: export\nassets: media\ndrafts: [notes/draft.md]')
  expect(load_config(config_path)).toMatchObject({
    content: path.join(tmp, 'notes'),
    output: path.join(tmp, 'export'),
  })
  expect(load_config(config_path, { content: './other-docs', output: './other-export' })).toMatchObject({
    dir: tmp,
    content: path.resolve('other-docs'),
    output: path.resolve('other-export'),
    assets: path.join(tmp, 'media'),
    drafts: ['notes/draft.md'],
  })
})

test('keeps legacy feed selection and only enables legacy cards when requested', () => {
  const legacy = 'title: t\nfeed_url: /updates/\n'
  const feed = { path: '/updates', include: ['updates/'] }
  expect(load_config(write_yaml(legacy)).feed).toEqual({ ...feed, cards: false })
  expect(load_config(write_yaml(legacy + 'expandable_feed: true')).feed).toEqual({ ...feed, cards: true })
})

test('uses the feed block when both current and legacy settings are present', () => {
  const config_path = write_yaml('title: t\nfeed_url: old\nexpandable_feed: false\n' +
    'feed:\n  path: /news/\n  include: [updates/, guide.md]\n')
  expect(load_config(config_path).feed).toEqual({ path: '/news', include: ['updates/', 'guide.md'], cards: true })
})


describe('load_config — frontmatter', () => {
  test('test_frontmatter_defaults_applied', () => {
    const cfg = load_config(write_yaml('title: t'))
    expect(cfg.frontmatter.title).toBe(DEFAULTS.frontmatter.title)
    expect(cfg.frontmatter.facets.categories.key).toEqual(['categories'])
    expect(cfg.frontmatter.facets.tags.key).toEqual(['tags'])
    expect(cfg.frontmatter.facets.status.key).toEqual(['status'])
    expect(cfg.frontmatter.groups).toBeUndefined()
  })

  test('test_fields_rename_rejected', () => {
    const p = write_yaml('title: t\nfields:\n  title: title\n')
    expect(() => load_config(p)).toThrow(/renamed to 'frontmatter'/)
  })

  test('test_frontmatter_none_disables_mapping', () => {
    const cfg = load_config(write_yaml('title: t\nfrontmatter:\n  title: none\n'))
    expect(cfg.frontmatter.title).toBeNull()
  })

  test('test_frontmatter_remap_kept', () => {
    const cfg = load_config(write_yaml('title: t\nfrontmatter:\n  title: heading\n'))
    expect(cfg.frontmatter.title).toBe('heading')
  })

  test('test_frontmatter_list_mapping_kept', () => {
    const cfg = load_config(write_yaml('title: t\nfrontmatter:\n  description: [summary, desc]\n'))
    expect(cfg.frontmatter.description).toEqual(['summary', 'desc'])
  })
})


describe('load_config — frontmatter facets', () => {
  test('test_facet_defaults_filled', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    tags:
      key: tags
`))
    expect(cfg.frontmatter.facets.tags).toMatchObject({
      key: ['tags'], label: 'Tags', sort: 'alpha',
    })
  })

  test('test_facet_key_list', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    tags:
      key: [tags, categories]
`))
    expect(cfg.frontmatter.facets.tags.key).toEqual(['tags', 'categories'])
  })

  test('test_facet_label_from_name', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    doc_status:
      key: s
`))
    expect(cfg.frontmatter.facets.doc_status.label).toBe('Doc Status')
  })

  test('test_facet_hue_from_named_color', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    a:
      key: a
      color: rose
`))
    expect(cfg.frontmatter.facets.a.hue).toBe(340)
  })

  test('test_facet_hue_from_raw_number', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    a:
      key: a
      color: 42
`))
    expect(cfg.frontmatter.facets.a.hue).toBe(42)
  })

  test('test_facet_hue_cycles_palette_in_order', () => {
    const cfg = load_config(write_yaml(`title: t
frontmatter:
  facets:
    a: { key: a }
    b: { key: b }
`))
    expect([cfg.frontmatter.facets.a.hue, cfg.frontmatter.facets.b.hue]).toEqual([340, 150])
  })

  test('test_facet_missing_key_throws', () => {
    const p = write_yaml(`title: t
frontmatter:
  facets:
    a: { label: A }
`)
    expect(() => load_config(p)).toThrow(/frontmatter.facets.a requires a 'key'/)
  })

  test('test_facet_field_rename_rejected', () => {
    const p = write_yaml(`title: t
frontmatter:
  facets:
    a: { field: a }
`)
    expect(() => load_config(p)).toThrow(/field was renamed to 'key'/)
  })

  test('test_facet_legacy_flags_rejected', () => {
    const p = write_yaml(`title: t
frontmatter:
  facets:
    a: { key: a, index: true }
`)
    expect(() => load_config(p)).toThrow(/index.*not supported/)
  })

  test('test_top_level_groups_rejected', () => {
    const p = write_yaml('title: t\ngroups:\n  Tags: [tags]\n')
    expect(() => load_config(p)).toThrow(/use frontmatter.facets/)
  })

  test('test_top_level_facets_rejected', () => {
    const p = write_yaml('title: t\nfacets:\n  a: { key: a }\n')
    expect(() => load_config(p)).toThrow(/belongs under frontmatter.facets/)
  })

  test.each([
    ['color: nope', /unknown color/],
    ['sort: vibes',  /unknown frontmatter.facets.a.sort/],
    ['sort: listed', /unknown frontmatter.facets.a.sort/],
  ])('test_facet_invalid_%s_throws', (line, pattern) => {
    const p = write_yaml(`title: t
frontmatter:
  facets:
    a: { key: a, ${line} }
`)
    expect(() => load_config(p)).toThrow(pattern)
  })
})


test('legacy edition field becomes a normal facet and sidebar groups are retired', () => {
  const cfg = load_config(write_yaml(`title: t
versioning: { key: edition, inherit: true, history: true }
display: { sidebar: [pages, Versions], navbar: [feed], header: [edition] }
frontmatter: { groups: { Versions: versioning } }
`))
  expect(cfg.frontmatter.facets.edition.key).toEqual(['edition'])
  expect(cfg.versioning).toBeUndefined()
  expect(cfg.display.sidebar).toBeUndefined()
  expect(cfg.frontmatter.groups).toBeUndefined()
  expect(cfg.display.navbar).toEqual(['browse', 'feed'])
})

describe('load_config — display lists', () => {
  test('test_display_defaults_applied', () => {
    const cfg = load_config(write_yaml('title: t'))
    expect(cfg.display).toMatchObject(DEFAULTS.display)
  })

  test('test_contents_list_is_rejected', () => {
    expect(() => load_config(write_yaml('title: t\ndisplay:\n  contents: [description]\n')))
      .toThrow(/display\.contents is no longer supported/)
  })

  test('test_crumbs_disabled', () => {
    expect(load_config(write_yaml('title: t\ndisplay:\n  crumbs: false\n')).display.crumbs).toBe(false)
  })

  test('test_crumbs_rejects_list', () => {
    expect(() => load_config(write_yaml('title: t\ndisplay:\n  crumbs: [home, path]\n')))
      .toThrow(/display\.crumbs must be true or false/)
  })

  test('test_header_accepts_field_key', () => {
    const p = write_yaml(`title: t
versioning: { key: version }
frontmatter:
  facets:
    tags: { key: tags }
display:
  header: [date, version]
`)
    expect(load_config(p).display.header).toEqual(['date', 'version'])
  })

  test('test_header_unknown_group_throws', () => {
    const p = write_yaml('title: t\ndisplay:\n  header: [date, nope]\n')
    expect(() => load_config(p)).toThrow(/unknown display.header element 'nope'/)
  })

  test('test_unknown_display_list_throws', () => {
    const p = write_yaml('title: t\ndisplay:\n  info: [description]\n')
    expect(() => load_config(p)).toThrow(/unknown display list 'info'/)
  })

  test('test_display_non_list_throws', () => {
    const p = write_yaml('title: t\ndisplay:\n  toc: description\n')
    expect(() => load_config(p)).toThrow(/display.toc must be a list/)
  })


})


describe('resolve_theme — preset tables', () => {
  test.each(Object.entries(COLOR_PRESETS))(
    'test_theme_color_preset_%s', (name, preset) => {
      const theme = resolve_theme({ color: name, typeset: 'sans' })
      expect(theme.hue).toEqual(preset.hue)
      expect(theme.saturation).toBe(preset.saturation)
    }
  )

  test.each(Object.entries(TYPESETS))(
    'test_theme_typeset_preset_%s', (name, stack) => {
      expect(resolve_theme({ color: 'default', typeset: name }).font_stack).toBe(stack)
    }
  )
})


test('retired source settings are dropped while the navbar repository URL is preserved', () => {
  const cfg = load_config(write_yaml('title: t\nrepo_url: https://github.com/x/y\nedit: { branch: main }\ndisplay: { toc: [description, edit] }'))
  expect(cfg.edit).toBeUndefined()
  expect(cfg.display.toc).toEqual(['description'])
  expect(cfg.repo_url).toBe('https://github.com/x/y')
})

test('related links preserve the configured titles, URLs, and order', () => {
  const cfg = load_config(write_yaml('title: t\nrelated_links:\n  - { title: Guide, url: /guide/ }\n  - { title: Forum, url: https://example.com/forum }'))
  expect(cfg.related_links).toEqual([
    { name: 'Guide', href: '/guide/' },
    { name: 'Forum', href: 'https://example.com/forum' },
  ])
})

test('related links require a title and a web destination', () => {
  expect(() => load_config(write_yaml('title: t\nrelated_links:\n  - { title: Invalid, url: "javascript:alert(1)" }')))
    .toThrow('related_links[0]')
})

describe('support banner config', () => {
  test.each(['https://example.com/support', '/support/'])('writes the support destination %s', url => {
    const cfg = load_config(write_yaml(`title: t\nsupport:\n  enabled: true\n  url: ${url}`))
    write_site_config(cfg, tmp)
    expect(fs.readFileSync(path.join(tmp, 'site.config.js'), 'utf8')).toContain(`support: ${JSON.stringify({ url, title: 'Support' })}`)
  })

  test('writes the custom support link title', () => {
    const cfg = load_config(write_yaml('title: t\nsupport:\n  title: Support the project\n  url: /support/'))
    expect(cfg.support).toEqual({ url: '/support/', title: 'Support the project' })
  })

  test.each(['', '\nsupport: false', '\nsupport:\n  enabled: false\n  url: /support/'])('hides an unconfigured or disabled link (%s)', setting => {
    expect(load_config(write_yaml('title: t' + setting)).support).toBeNull()
  })

  test.each(['', 'javascript:alert(1)', '//example.com/support'])('rejects an invalid enabled destination (%s)', url => {
    expect(() => load_config(write_yaml(`title: t\nsupport:\n  enabled: true\n  url: '${url}'`))).toThrow('support.url')
  })
})


describe('write_site_config — generated keys', () => {
  test('test_write_site_config_includes_theme_keys', () => {
    const cfg = load_config(write_yaml('title: t\nicon: assets/mark.svg\ndescription: d\nfooter: f\ntheme:\n  default: modern\n  color: emerald'))
    write_site_config(cfg, tmp)
    const out = require(path.join(tmp, 'site.config.js'))
    expect(out.description).toBe('d')
    expect(out.icon).toBe('/assets/mark.svg')
    expect(out.footer).toBe('f')
    expect(out.theme).toEqual({
      default: 'modern', color: 'emerald', typeset: 'sans', navbar: '', footer: '',
      hue: 161, saturation: 94, font_stack: '',
    })
  })

  test('test_write_site_config_omits_removed_keys', () => {
    write_site_config(load_config(write_yaml('title: t')), tmp)
    const out = require(path.join(tmp, 'site.config.js'))
    expect(out.icon).toBe('')
    expect(out).not.toHaveProperty('collections')
    expect(out).not.toHaveProperty('sidebar')
    expect(out).not.toHaveProperty('content_style')
    expect(out).not.toHaveProperty('theme_mood')
    expect(out).not.toHaveProperty('logo_seed')
    expect(out).not.toHaveProperty('meta_sidebar')
    expect(out).not.toHaveProperty('extract')
    expect(out).not.toHaveProperty('flatten')
    expect(out).not.toHaveProperty('page_tags')
    expect(out).not.toHaveProperty('section_tags')
  })
})
