/**
 * The right sidebar's page metadata, recent posts, and site links.
 *
 * Above the xl breakpoint Nextra renders the headings before the page metadata.
 */
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { useSection, find_page } from './SectionContext'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'


// Longest entry name rendered in full; past this, Sections and Related elide. Sized to
// one line of a panel column (12rem) so a capped name never wraps.
const NAME_CAP = 26


export function cap_name(name) {
  /** Elide a long entry name, breaking on the last whole word that fits. */
  const text = String(name || '')
  if (text.length <= NAME_CAP) return text
  return `${text.slice(0, NAME_CAP).replace(/\s+\S*$/, '')}…`
}


function external_label(href) {
  try { return new URL(href).hostname.replace(/^www\./, '') }
  catch { return href }
}


function related_items(page) {
  /** Related entries: resolved internal links, intentional external links, then related[]. */
  const items = []
  const seen = new Set()

  for (const href of page.links || []) {
    const linked = find_page(href)
    if (linked) {
      if (seen.has(linked.url)) continue
      seen.add(linked.url)
      items.push({ href: linked.url, name: linked.name, external: false })
      continue
    }
    if (/^https?:\/\//i.test(href)) {
      if (seen.has(href)) continue
      seen.add(href)
      items.push({ href, name: external_label(href), external: true })
    }
    // Fragments / unresolved internals are dropped — not useful in Related
  }

  for (const r of page.related || []) {
    if (!r?.url || seen.has(r.url)) continue
    seen.add(r.url)
    items.push({ href: r.url, name: r.name, external: /^https?:\/\//i.test(r.url) })
  }

  return items
}


function Label({ children }) {
  return <p className="panel-label">{children}</p>
}


function Description({ page }) {
  return (
    <div className="page-contents-block page-contents-summary">
      <Label>Description</Label>
      <p className="page-contents-desc">{page.desc}</p>
    </div>
  )
}


function Sections({ sections, on_navigate, format_name }) {
  return (
    <div className="page-contents-block">
      <Label>Page sections</Label>
      <ul className="page-contents-list">
        {sections.map((section, i) => {
          const id = section.id
          return (
            <li key={`${section.name}-${i}`} className={section.level >= 3 ? 'page-contents-sub' : undefined}>
              <a
                href={`#${id}`}
                title={section.name}
                onClick={on_navigate}
              >
                {format_name(section.name)}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}


function SidebarLinks({ label, links, format_name }) {
  return (
    <div className="page-contents-block">
      <Label>{label}</Label>
      <div className="page-contents-links">
        {links.map(({ href, name, external }) => (
          <div key={href} className="related-link">
            {external
              ? <a href={href} title={name} target="_blank" rel="noopener noreferrer">{format_name(name)}</a>
              : <Link href={href} title={name}>{format_name(name)}</Link>}
          </div>
        ))}
      </div>
    </div>
  )
}


function ContentsToggle({ children, render_header }) {
  const [open, set_open] = useState(false)
  const id = useId()
  const button = useRef(null)
  const panel = useRef(null)

  useEffect(() => {
    if (open) panel.current.focus()
  }, [open])

  function close_on_escape(event) {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    set_open(false)
    button.current.focus()
  }

  return (
    <>
      {render_header(
        <button type="button" className="icon-link page-contents-toggle" ref={button}
          aria-label="Page contents" aria-expanded={open} aria-controls={id} title="Page contents"
          onClick={() => set_open(!open)}>
          <span className="page-contents-icon" aria-hidden="true">i</span>
        </button>
      )}
      <section id={id} className="page-contents-panel" ref={panel} tabIndex={-1}
        aria-label="Page contents" hidden={!open} onKeyDown={close_on_escape}>
        {children}
      </section>
    </>
  )
}


export default function PageContents({ order, on_navigate, render_header }) {
  const { page, sections } = useSection()
  if (!page) return render_header?.() ?? null

  const related = order.includes('related') ? related_items(page) : []
  const relatedPages = related.filter(item => !item.external)
  const relatedLinks = new Map(related.filter(item => item.external).map(item => [item.href, item]))
  for (const link of siteConfig.related_links || []) {
    relatedLinks.set(link.href, { ...link, external: /^https?:\/\//i.test(link.href) })
  }
  const posts = siteMeta.recent_posts || []
  const format_name = render_header ? name => name : cap_name
  const items = order.flatMap(item => {
    if (item === 'description' && page.desc) return <Description key={item} page={page} />
    if (item === 'sections' && sections.length) return <Sections key={item} sections={sections} on_navigate={on_navigate} format_name={format_name} />
    if (item === 'related' && relatedPages.length) return <SidebarLinks key={item} label="Related Pages" links={relatedPages} format_name={format_name} />
    return []
  })
  if (!items.length && !relatedLinks.size && !posts.length) return render_header?.() ?? null

  const contents = (
    <div className="page-contents">
      {items}
      {relatedLinks.size > 0 && <SidebarLinks label="Related Links" links={[...relatedLinks.values()]} format_name={format_name} />}
      {posts.length > 0 && <SidebarLinks label="Recent Posts" links={posts} format_name={format_name} />}
    </div>
  )

  if (!render_header) return contents

  return (
    <ContentsToggle key={page.url} render_header={render_header}>
      {contents}
    </ContentsToggle>
  )
}


const TOC_TAIL = siteConfig.display.toc.filter(item => item !== 'sections')


export function TocHeading({ children }) {
  /** Nextra's sidebar heading slot, capped the way our own lists are. */
  if (typeof children !== 'string') return children
  return <span title={children}>{cap_name(children)}</span>
}


export function TocExtra() {
  return <PageContents order={TOC_TAIL} />
}
