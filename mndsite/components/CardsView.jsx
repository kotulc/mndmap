/**
 * Cards view: the Browse Pages button, which shows the site as mndmap's deck of cards. The deck takes
 * the site's colours and font, fills the article column in place of the page, and opens at the overview
 * with the page picked. The address (and with it the sidebar) follows the card opened, while the page
 * loaded stays; loaded with a card's address, a page opens there. The button again, or any link out of
 * the deck, leaves it; once opened, Esc (or Backspace) on a page opens them again, at the card read
 * (else the page's card). Without a deck (a site mndmap did not build), it is a link to the Browse page.
 */
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import Router from 'next/router'
import siteConfig from '../site.config'
import siteMeta from '../public/site-meta.json'
import { browseFilter, group_chips, header_field_keys } from './facets'


const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
const ASSETS = `${BASE}/_assets/mndmap`

// The deck's colours from the site's: neutrals mixed from the page and its text, the accent its primary
const mix = (ink, k) => `color-mix(in oklab,${ink} ${k}%,var(--site-chrome-bg))`
const STYLE = `
.mm-cardsview{flex:1;min-width:0;position:sticky;top:var(--nextra-navbar-height);
height:calc(100vh - var(--nextra-navbar-height) - var(--support-banner-height, 0px));display:flex;flex-direction:column}
.mm-hosted{--mm-ground:var(--site-chrome-bg);--mm-fill:${mix('var(--site-gray-900)', 4)};
--mm-raised:${mix('var(--site-gray-900)', 8)};--mm-line:${mix('var(--site-gray-900)', 16)};
--mm-stroke:${mix('var(--site-gray-900)', 32)};--mm-dim:var(--site-gray-500);--mm-ink:var(--site-gray-900);
--mm-accent:var(--site-primary-600);--mm-route:${mix('var(--site-primary-600)', 45)};
--mm-wash:${mix('var(--site-primary-600)', 10)};--mm-route-head:${mix('var(--site-gray-900)', 60)};
--mm-warn:oklch(var(--mm-edge-l) .14 50);--mm-id:var(--mm-stroke);--mm-edge-l:.6;
flex:1;min-height:0}
.dark .mm-hosted{--mm-edge-l:.72}
.mm-hosted .mm-deck{height:100%}
html.mm-cards article.nextra-content>main,html.mm-cards .nextra-toc,html.mm-cards footer{display:none}
html.mm-cards{overflow:hidden}
html.mm-cards :has(>article.nextra-content){padding-right:0}
.browse-link[aria-expanded=true]{color:var(--site-primary-600)}`


// An image beside its page (`/updates/images/a.svg`), published by mndsite under `/images/updates/`
const IMAGE = /(<img src=\\")((?:\/[^"\/]+)+?)\/images\//g

// An image addressed from the site's root, which the base path goes before
const ROOTED = /(<img src=\\")\/(?!\/)/g


let loaded = null

// Set once the cards are opened, for the visit (the tab's session)
const USED = 'mndmap-cards-used'

/** Were the cards opened this visit? */
function opened() {
  try { return sessionStorage.getItem(USED) === '1' } catch { return false }
}

/** The deck's styles, script (`mndmap`) and the site's deck, loaded once from the assets folder. */
function load() {
  const add = (tag, props) => new Promise((done, fail) =>
    document.head.append(Object.assign(document.createElement(tag), { ...props, onload: done, onerror: fail })))
  loaded ??= Promise.all([
    add('script', { src: `${ASSETS}/runtime.js` }).then(() => window.mndmap),
    fetch(`${ASSETS}/site.json`).then(r => r.text()).then(text =>
      JSON.parse(text.replace(IMAGE, '$1/images$2/').replace(ROOTED, `$1${BASE}/`))),
    add('link', { rel: 'stylesheet', href: `${ASSETS}/cards.css` }),
  ])
  return loaded
}

/** The address a card is shown at: its page's, else its folder's (the site's for the root). */
function address(id, hrefs) {
  const [url] = id.split('#')
  return hrefs[url] ?? (url === '/' ? '/' : `${url}/`)
}

/** A page's label as its header shows it: worded and coloured as the site's chips, leading to Browse. */
function label({ key, term }) {
  const [chip] = group_chips({ [key]: [term] }, header_field_keys(siteConfig.display.header))
  if (!chip) return null
  const filter = browseFilter(chip.group, chip.term, chip.facet)
  const href = filter && siteMeta.browse ? `${siteMeta.browse}?${new URLSearchParams(filter)}` : undefined
  return { text: chip.term, href, cls: `chip-${key}` }
}

/** Show `path` in the address bar and sidebar, keeping the page loaded. */
function show(path) {
  if (Router.asPath.split('#')[0] === path.split('#')[0]) return Promise.resolve()
  return Router.replace({ pathname: Router.pathname, query: Router.query }, path, { shallow: true, scroll: false })
}


/** A path without the base path. */
function unbased(path) {
  return BASE && `${path}/`.startsWith(`${BASE}/`) ? path.slice(BASE.length) || '/' : path
}

/** A path without the base path, query, hash or trailing slash. */
function bare(path) {
  const at = path.split(/[?#]/)[0]
  return unbased(at).replace(/\/$/, '') || '/'
}

/** A path's query. */
function query(path) {
  return path.split('#')[0].split('?')[1] ?? ''
}


export default function CardsView({ children, ...props }) {
  const [on, setOn] = useState(false)
  const start = useRef(null)
  const back = useRef(null)
  const read = useRef(null)
  const used = useRef(false)

  /** Leave the cards for `to` (the page they were opened on, by default). Its own address is put back
   *  first, or the router takes a link to the address shown for a change of hash. */
  const leave = async (to = back.current) => {
    const own = back.current
    await show(own)
    flushSync(() => setOn(false))
    const hash = to.includes('#') ? to.slice(to.indexOf('#')) : ''
    if (bare(to) !== bare(own) || query(to) !== query(own)) return Router.push(to)
    history.replaceState(history.state, '', `${BASE}${own}${hash}`)
    requestAnimationFrame(() => {
      const mark = hash && document.getElementById(decodeURIComponent(hash.slice(1)))
      if (mark) mark.scrollIntoView()
    })
  }

  /** Open the cards at card `id`. */
  const open = id => {
    try { sessionStorage.setItem(USED, '1') } catch { /* storage blocked: this page only */ }
    used.current = true
    start.current = id
    back.current = Router.asPath.split('#')[0]
    setOn(true)
  }

  // A page loaded with a card's address opens there; a page going, by whatever way, closes the cards;
  // going back to an address that was a card's loads the page it names
  useEffect(() => {
    const arrive = () => {
      const hash = decodeURIComponent(location.hash.slice(1))
      if (hash.startsWith('/')) open(hash)
    }
    const arrived = (_, { shallow }) => { if (!shallow) arrive() }
    arrive()
    const close = (_, { shallow }) => { if (!shallow) setOn(false) }
    Router.events.on('routeChangeStart', close)
    Router.events.on('routeChangeComplete', arrived)
    Router.beforePopState(({ url, as }) => {
      if (bare(url) === bare(as)) return true
      Router.replace(bare(as))
      return false
    })
    return () => {
      Router.events.off('routeChangeStart', close)
      Router.events.off('routeChangeComplete', arrived)
      Router.beforePopState(() => true)
    }
  }, [])

  // On: the page hidden, the deck in the article column; links out of the deck leave it
  useEffect(() => {
    if (!on) return
    const article = document.querySelector('article.nextra-content')
    const missing = () => { setOn(false); Router.push(siteMeta.browse) }
    if (!article) { missing(); return }
    const view = Object.assign(document.createElement('div'), { className: 'mm-cardsview' })
    const host = Object.assign(document.createElement('div'), { className: 'mm-hosted' })
    const stop = new AbortController()
    const { signal } = stop
    const top = scrollY
    view.append(host)
    article.append(view)
    document.documentElement.classList.add('mm-cards')
    scrollTo(0, 0)
    load().then(([mndmap, data]) => {
      if (signal.aborted) return
      const focused = id => show(`${address(id, data.hrefs)}#${id}`)
      mndmap.mount(host, data, { start: start.current, picked: bare(back.current), signal, focused, label })
    }, missing)
    const out = e => {
      const a = e.target.closest?.('a[href]')
      if (!a || a.dataset.card || a.classList.contains('browse-link') || a.getAttribute('target')) return
      const to = new URL(a.href, location.href)
      // Another site's, or a file's, is the browser's to follow
      if (to.origin !== location.origin || /\.\w+$/.test(to.pathname)) return
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      e.stopPropagation()
      read.current = a.dataset.read ?? null
      const path = unbased(to.pathname)
      leave(path + to.search + to.hash)
    }
    // The site's links before the router hears of them; the deck's own once it has passed on them
    document.addEventListener('click', e => { if (!host.contains(e.target)) out(e) }, { signal, capture: true })
    host.addEventListener('click', out, { signal })
    return () => {
      stop.abort()
      view.remove()
      document.documentElement.classList.remove('mm-cards')
      scrollTo(0, top)
    }
  }, [on])

  // Off: Esc or Backspace on a page goes back up to the cards, at the card read from them, else the
  // page's own; only once the reader has opened the cards this visit
  useEffect(() => {
    if (on) return
    const up = e => {
      if (!used.current && !opened()) return
      if (!['Escape', 'Backspace'].includes(e.key) || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target.closest?.('input, textarea, select, [contenteditable], [role=dialog]')) return
      const here = bare(Router.asPath)
      open(read.current?.split('#')[0] === here ? read.current : here)
    }
    document.addEventListener('keydown', up)
    return () => document.removeEventListener('keydown', up)
  }, [on])

  return <>
    <style dangerouslySetInnerHTML={{ __html: STYLE }} />
    <Link {...props} href={siteMeta.browse} aria-expanded={on} onClick={e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      if (on) leave()
      else open('/')
    }}>{children}</Link>
  </>
}
