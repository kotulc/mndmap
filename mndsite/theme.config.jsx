import { useRouter } from 'next/router'
import Breadcrumbs from './components/Breadcrumbs'
import CardsView from './components/CardsView'
import PageHeader from './components/PageHeader'
import TagList from './components/TagList'
import PageContents, { TocExtra, TocHeading } from './components/PageContents'
import { SiteFooterLayout } from './components/SiteFooter'
import GitHubLink from './components/GitHubLink'
import FeedLink, { FeedSubscription } from './components/FeedLink'
import ThemeToggle from './components/ThemeToggle'
import NavbarSearch from './components/SiteSearch'
import { group_chips, header_field_keys } from './components/facets'
import { PageHeading } from './components/PageChrome'
import { useSection } from './components/SectionContext'
import siteConfig from './site.config'
import siteMeta from './public/site-meta.json'


function strip_trailing_slash(path) {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path
}

// Flat site-meta.json → url → page index
const PAGE_INDEX = Object.fromEntries(
  (siteMeta.pages || []).map(p => [strip_trailing_slash(p.url), p])
)


function use_page_meta() {
  /** Page record for the current route from public/site-meta.json. */
  const { route } = useRouter()
  return PAGE_INDEX[strip_trailing_slash(route)] || PAGE_INDEX[route] || {}
}


function PageMeta() {
  /** Metadata under the page title, driven by display.header: date and reading time in
   *  the metrics line, then facet chips, both in listed order. */
  const meta = use_page_meta()
  const header = siteConfig.display.header
  const chips = group_chips(meta.facets, header_field_keys(header))

  return (
    <>
      <TagList tags={chips} />
      <PageHeader
        date={header.includes('date') ? meta.published : ''}
        reading_time={header.includes('reading_time') ? (meta.metrics || {}).reading_time : null}
        order={header}
      />
    </>
  )
}


function bg_rules(selector, value) {
  /** Custom navbar/footer colors only — primary/background/none live in global.css. */
  if (!value || value === 'primary' || value === 'background' || value === 'none') return ''
  return `${selector}{background-color:${value}!important}`
}


function chip_rules(groups) {
  /** One chip color pair per frontmatter field key, from its group or versioning hue. */
  const pair = (name, hue) =>
    `.chip-${name}{background:hsl(${hue} 70% 92%);color:hsl(${hue} 55% 32%)}` +
    `:is(html[class~="dark"]) .chip-${name}` +
    `{background:hsl(${hue} 35% 22%);color:hsl(${hue} 70% 75%)}`

  const rules = []
  for (const spec of Object.values(groups || {})) {
    for (const key of spec.key || []) rules.push(pair(key, spec.hue))
  }
  return rules.join('')
}


const TOC_HAS_SECTIONS = siteConfig.display.toc.includes('sections')


const THEME_CSS = [
  siteConfig.theme.font_stack && `body{font-family:${siteConfig.theme.font_stack}}`,
  bg_rules('.nextra-nav-container-blur', siteConfig.theme.navbar),
  bg_rules('footer', siteConfig.theme.footer),
  chip_rules(siteConfig.frontmatter.facets),
].filter(Boolean).join('')


function PageTitle({ children, 'data-page-file': sourceFile }) {
  const { filePath } = useSection()
  const heading = <PageHeading>{children}</PageHeading>
  const render_header = toggle => (
    <>
      <Breadcrumbs heading={children} />
      <div className="page-title-row">
        {toggle ? <div className="page-title-heading">{heading}{toggle}</div> : heading}
        <FeedSubscription />
      </div>
      <PageMeta />
    </>
  )

  if (!sourceFile || sourceFile !== filePath) return render_header()
  return <PageContents order={siteConfig.display.toc} render_header={render_header} />
}


function PageContentsWithoutTitle({ 'data-page-file': sourceFile }) {
  const { filePath } = useSection()
  // An imported MDX fragment shares the page's components and context.
  if (sourceFile !== filePath) return null
  return <PageContents order={siteConfig.display.toc} render_header={toggle => toggle} />
}


export default {
  logoLink: siteConfig.landing_page || true,
  logo: (
    <span className="site-logo">
      {siteConfig.icon && (
        <img className={siteConfig.icon === '/assets/mnd.svg' ? 'site-logo-monochrome' : undefined}
          src={(process.env.NEXT_PUBLIC_BASE_PATH || '') + siteConfig.icon} width="28" height="28" alt="" />
      )}
      <span>{siteConfig.title}</span>
    </span>
  ),
  primaryHue: siteConfig.theme.hue,
  primarySaturation: siteConfig.theme.saturation,
  darkMode: false,   // the navbar toggle is ours; Nextra's sidebar copy is never used
  search: { component: NavbarSearch },
  navbar: {
    extraContent: (
      <div className="navbar-icons">
        {siteConfig.display.navbar.map(item => {
          if (item === 'browse') return (
            <CardsView key={item} className="icon-link browse-link" aria-label="Browse pages" title="Browse pages">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.25" />
                <rect x="14" y="3" width="7" height="7" rx="1.25" />
                <rect x="3" y="14" width="7" height="7" rx="1.25" />
                <rect x="14" y="14" width="7" height="7" rx="1.25" />
              </svg>
            </CardsView>
          )
          if (item === 'theme') return <ThemeToggle key={item} />
          if (item === 'feed') return <FeedLink key={item} />
          if (item === 'github') return <GitHubLink key={item} />
          return null
        })}
      </div>
    ),
  },
  footer: { component: SiteFooterLayout },
  useNextSeoProps() {
    const { pathname } = useRouter()
    const meta = use_page_meta()
    return {
      titleTemplate: pathname === siteMeta.browse && siteConfig.homepage_feed ? '%s' : `%s – ${siteConfig.title}`,
      description: meta.desc || siteConfig.description || undefined,
    }
  },
  head: (
    <>
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      {siteConfig.description && <meta name="description" content={siteConfig.description} />}
      {THEME_CSS && <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />}
    </>
  ),
  feedback: { content: null },
  editLink: { component: null },
  // Nextra renders the section list and scroll-spy above the page metadata.
  toc: TOC_HAS_SECTIONS
    ? { title: <span className="panel-label page-contents-heading">Page sections</span>, extraContent: <TocExtra />, headingComponent: TocHeading }
    : { component: () => <PageContents order={siteConfig.display.toc} /> },
  components: {
    h1: PageTitle,
    'mnd-page-contents': PageContentsWithoutTitle,
  },
}
