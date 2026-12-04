const fs   = require('fs')
const path = require('path')

const OUT = path.join(__dirname, '../../dist')


test('test_build_out_dir_exists', () => {
  expect(fs.existsSync(OUT)).toBe(true)
})

test('the root landing page and logo link to About', () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const base = JSON.parse(page.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  expect(page.querySelector('main a').getAttribute('href')).toBe(base + '/about/')
  expect(page.querySelector('.site-logo').closest('a').getAttribute('href')).toBe(base + '/about/')
  expect(page.querySelector('nav a[aria-label="Browse pages"]').getAttribute('href')).toBe(base + '/browse/')
})

test('test_build_images_copied', () => {
  expect(fs.existsSync(path.join(OUT, 'images'))).toBe(true)
})

test('published documentation links to the exported Feed page and current repository', () => {
  const read = file => new DOMParser().parseFromString(
    fs.readFileSync(path.join(OUT, file), 'utf8'), 'text/html'
  )
  const home = read('index.html')
  const updates = read('updates/index.html')
  const base = JSON.parse(home.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  const logo = home.querySelector('nav .site-logo')
  expect(logo.textContent).toBe('MndSite')
  expect(logo.querySelector('img.site-logo-monochrome').getAttribute('src')).toBe(base + '/assets/mnd.svg')
  expect(home.querySelector('head link[rel="icon"]').getAttribute('href')).toBe(base + '/assets/mnd.svg')
  expect(fs.existsSync(path.join(OUT, 'assets/mnd.svg'))).toBe(true)
  const feed = home.querySelector('nav a[aria-label="Feed"]')
  expect(feed.getAttribute('href')).toBe(base + '/updates/')
  expect(feed.querySelector('svg')).not.toBeNull()
  expect(feed.textContent.trim()).toBe('')
  expect(updates.querySelector('main h1').textContent).toBe('Feed')
  expect(updates.querySelectorAll('input[type="search"]')).toHaveLength(1)
  expect(updates.querySelector('nav input[aria-label="Search feed"]').form.getAttribute('action'))
    .toBe(base + '/updates/')
  expect(home.querySelector('nav a[type="application/rss+xml"]')).toBeNull()
  const rss = updates.querySelector('article a[type="application/rss+xml"]')
  expect(rss.previousElementSibling).toBe(updates.querySelector('main h1'))
  expect(updates.querySelector('main .nx-border-t a[title]')).toBeNull()
  expect(read('updates/welcome/index.html').querySelector('main .nx-border-t a[title]')).not.toBeNull()
  expect(read('about/index.html').querySelector('main .nx-border-t a[title]')).not.toBeNull()
  expect([...updates.querySelectorAll('.nextra-sidebar-container button')].some(button => button.textContent.trim() === 'Updates'))
    .toBe(true)
  expect([...updates.querySelectorAll('.nextra-sidebar-container a[href*="/updates/"]')].map(a => a.textContent))
    .toEqual(['Publishing Updates', 'Simplification', 'Welcome'])
  expect(rss.textContent).toBe('Subscribe via RSS')
  expect(rss.getAttribute('href')).toBe('https://kotulc.github.io/mndsite/rss.xml')
  expect(fs.existsSync(path.join(OUT, 'rss.xml'))).toBe(true)
  const posts = JSON.parse(fs.readFileSync(path.join(OUT, 'post-feed.json'), 'utf8'))
  const cards = [...updates.querySelectorAll('.published-feed .mnd-feed-entry')]
  expect(cards.map(card => card.getAttribute('href'))).toEqual(posts.map(post => base + post.href + '/'))
  expect(cards.map(card => card.querySelector('.mnd-feed-search-excerpt').textContent))
    .toEqual(posts.map(post => post.summary))
  expect(updates.querySelector('a[aria-label="GitHub repository"]').getAttribute('href'))
    .toBe('https://github.com/kotulc/mndsite')
  const specification = read('specifications/specification/index.html')
  for (const link of specification.querySelectorAll('a[href]')) {
    expect(link.getAttribute('href')).not.toMatch(/(?:nlp-mn?dsite|\/\.\.\.(?:\/|$))/i)
  }
})

test('the Pages feed shows a card for every published page and retains the site tree', () => {
  const html = fs.readFileSync(path.join(OUT, 'browse/index.html'), 'utf8')
  const listing = new DOMParser().parseFromString(html, 'text/html')
  const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'site-meta.json'), 'utf8'))
  const cards = [...listing.querySelectorAll('.page-feed .mnd-feed-entry')]
  const titles = cards.map(card => card.querySelector('.mnd-feed-title').textContent)
  const sidebar = listing.querySelector('.nextra-sidebar-container')
  const base = JSON.parse(listing.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''

  expect(listing.querySelector('main h1').textContent).toBe('Pages')
  expect(listing.title).toBe('Pages')
  expect([...titles].sort()).toEqual(meta.pages.map(page => page.name).sort())
  const pagesByRoute = new Map(meta.pages.map(page => [page.url, page]))
  expect(titles).toEqual(meta.reading_order.map(url => pagesByRoute.get(url).name))
  expect(cards.map(card => card.getAttribute('href'))).toEqual(meta.reading_order.map(url => base + url + '/'))
  expect(cards.map(card => card.querySelector('.mnd-feed-search-excerpt')?.textContent || '')).toEqual(
    meta.reading_order.map(url => {
      const page = pagesByRoute.get(url)
      return page.desc || page.excerpt || ''
    })
  )
  const controls = listing.querySelector('.page-feed .feed-controls')
  expect(listing.querySelectorAll('input[type="search"]')).toHaveLength(1)
  expect(listing.querySelector('nav input[aria-label="Search pages"]').form.getAttribute('action')).toBe(base + '/browse/')
  expect(controls.querySelector('select[aria-label="Filter pages by label"] optgroup')).not.toBeNull()
  expect([...controls.querySelector('select[aria-label="Sort pages"]').options].map(option => option.text))
    .toEqual(['Reading order', 'Newest first', 'Oldest first'])
  expect(listing.querySelector('.published-feed')).toBeNull()
  expect([...sidebar.querySelectorAll('a')].slice(0, 3).map(link => link.textContent))
    .toEqual(['About', 'Getting Started', 'Configuration'])
  expect(sidebar.querySelector('a[href$="/about/"]')).not.toBeNull()
})

test('article search and labels link to the published page results', () => {
  const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'site-meta.json'), 'utf8'))
  const parse = file => new DOMParser().parseFromString(fs.readFileSync(path.join(OUT, file), 'utf8'), 'text/html')
  const article = parse('about/index.html')
  const base = JSON.parse(article.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  const link = meta.browse === '/' ? base + '/' : base + meta.browse + '/'
  expect(article.querySelector('nav input[aria-label="Search site"]').form.getAttribute('action')).toBe(link)
  expect(article.querySelector('.tag-list a.chip-tags').getAttribute('href')).toContain((meta.browse === '/' ? base + '/?' : link + '?'))
  const listingPath = meta.browse === '/' ? 'index.html' : meta.browse.slice(1) + '/index.html'
  const listing = parse(listingPath)
  expect(listing.querySelector('main h1').textContent).toBe('Pages')
  expect(listing.title).toMatch(/^Pages/)
  expect(listing.querySelectorAll('input[type="search"]')).toHaveLength(1)
  expect(listing.querySelector('.nextra-nav-container input[type="search"]')).not.toBeNull()
  expect(listing.querySelector('.nextra-sidebar-container a[href$="/about/"]')).not.toBeNull()
  const cards = [...listing.querySelectorAll('.page-feed a.mnd-feed-entry')]
  expect(cards).toHaveLength(meta.pages.length)
  expect(cards.some(card => card.querySelector('.mnd-feed-title').textContent === 'Future Plans')).toBe(false)
})

test('exported Contents links resolve to the rendered headings', () => {
  const html = fs.readFileSync(path.join(OUT, 'archive/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const toc = page.querySelector('.nextra-toc')
  expect(toc).not.toBeNull()
  expect(toc.querySelector('.panel-label').textContent).toBe('Page sections')
  expect(toc.querySelector('.page-contents-summary .panel-label').textContent).toBe('Description')
  expect(page.querySelector('.nextra-menu-desktop a[href^="#"]')).toBeNull()
  const links = toc.querySelectorAll('a[href^="#"]')
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) expect(page.getElementById(link.hash.slice(1))).not.toBeNull()
})

test('the article sidebar shows related pages and recent posts, with support before the footer', () => {
  const html = fs.readFileSync(path.join(OUT, 'configuration/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const blocks = [...page.querySelectorAll('.nextra-toc .page-contents-block')]
  expect(blocks.map(block => block.querySelector('.panel-label').textContent))
    .toEqual(['Related Pages', 'Related Links', 'Recent Posts'])
  const relatedLinks = [...blocks[1].querySelectorAll('a')].map(link => ({
    text: link.textContent,
    href: link.getAttribute('href'),
  }))
  expect(relatedLinks).toEqual(expect.arrayContaining([
    { text: 'jsonfeed.org', href: 'https://jsonfeed.org/version/1.1' },
    { text: 'MndSite on GitHub', href: 'https://github.com/kotulc/mndsite' },
  ]))
  expect([...blocks[2].querySelectorAll('a')].map(link => link.title))
    .toEqual(['Publishing Updates', 'Welcome'])
  const banner = page.querySelector('.support-banner')
  expect(banner.querySelector('a').getAttribute('href')).toBe('https://example.com/support')
  expect(banner.nextElementSibling.tagName).toBe('FOOTER')
  const footerIcon = banner.nextElementSibling.querySelector('img.site-footer-icon.site-logo-monochrome')
  const base = JSON.parse(page.getElementById('__NEXT_DATA__').textContent).assetPrefix || ''
  expect(footerIcon.getAttribute('src')).toBe(base + '/assets/mnd.svg')
})

test('reading cards keep article content, navigation, and search anchors in sync', () => {
  const html = fs.readFileSync(path.join(OUT, 'features/content-pipeline/index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const cards = [...page.querySelectorAll('details[data-reading-card]')]
  const ids = cards.map(card => card.dataset.readingCard)
  const search = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8'))
  const entry = search['/features/content-pipeline']
  expect(ids).toEqual(['pipeline-workflow', 'running-ingest', 'what-ingest-does',
    'source-layout-rules', 'cross-project-contract'])
  expect(entry.cards.map(card => card.id)).toEqual(ids)
  expect(page.querySelector('.reading-controls button').textContent).toBe('Expand sections')
  const hint = page.querySelector('.reading-continue')
  expect(hint.textContent).toBe('[Continue reading]')
  expect(hint.previousElementSibling.textContent).toBe('Running ingest')
  expect(hint.closest('details')).toBe(cards[1])
  expect(ids.every(id => page.querySelector(`.nextra-toc a[href="#${id}"]`))).toBe(true)
  expect(cards.every((card, index) => card.querySelector('summary') === page.getElementById(ids[index]))).toBe(true)
  expect(cards[0].contains(page.getElementById('mndsite-owns'))).toBe(true)
  expect(cards[1].querySelector('pre').textContent).toContain('npm run ingest')
  expect(page.querySelector('.reading-article .reading-card-links')).toBeNull()
  expect([...page.querySelectorAll('main > .nx-border-t > a[title]')].map(link => link.title))
    .toEqual(['Components', 'Deployment'])
  expect(entry.cards[1].text).toContain('npm run ingest')
  expect(typeof search['/features/overview']).toBe('string')
})

test.each([
  ['features/content-pipeline', 'pipeline-workflow'],
  ['getting-started', 'prerequisites'],
  ['features/components', 'current-components'],
])('only the first reading card starts open on /%s', (route, first) => {
  const html = fs.readFileSync(path.join(OUT, route, 'index.html'), 'utf8')
  const page = new DOMParser().parseFromString(html, 'text/html')
  const open = [...page.querySelectorAll('.reading-card-list details[open]')]
  expect(open.map(card => card.dataset.readingCard)).toEqual([first])
})

test('site defaults fold H2 sections and the Components pilot also folds H3', () => {
  const parse = route => new DOMParser().parseFromString(
    fs.readFileSync(path.join(OUT, route, 'index.html'), 'utf8'), 'text/html',
  )
  const search = JSON.parse(fs.readFileSync(path.join(OUT, 'search-index.json'), 'utf8'))
  const about = parse('about')
  const components = parse('features/components')
  const child = components.getElementById('taglist')
  const details = child.closest('details')

  expect(about.querySelectorAll('.reading-card-list > details').length).toBeGreaterThan(0)
  expect(about.querySelector('.reading-subsection')).toBeNull()
  expect(parse('features/overview').querySelector('.reading-article')).toBeNull()
  expect(details.classList.contains('reading-subsection')).toBe(true)
  expect(details.parentElement.closest('details').dataset.readingCard).toBe('component-reference')
  expect(search['/features/components'].cards.find(card => card.id === 'taglist').parents)
    .toEqual(['Component reference'])
  expect(components.querySelectorAll('#taglist')).toHaveLength(1)
})
