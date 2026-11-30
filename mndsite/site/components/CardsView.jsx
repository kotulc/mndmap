/**
 * Cards view: switches a page between its text and the site's deck of cards. mndmap's build puts
 * it atop every page; this is mndsite's side of the deck. The deck takes the site's colours and
 * font, fills the article column in place of the page's text and contents, and opens at the
 * heading being read; Esc zooms out to the page's folder and the site. The address (and with it the
 * sidebar) follows the card in focus, while the page loaded stays. Leaving it goes
 * to the page and heading of the card in focus. The reader's choice holds across pages.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Router from 'next/router'


const KEY = 'mndmap-view'

// The deck's colours from the site's: neutrals mixed from the page and its text, the accent its primary
const mix = (ink, k) => `color-mix(in oklab,${ink} ${k}%,var(--site-chrome-bg))`
const STYLE = `
.mm-cardsview{flex:1;min-width:0;position:sticky;top:var(--nextra-navbar-height);
height:calc(100vh - var(--nextra-navbar-height) - var(--support-banner-height, 0px));display:flex;flex-direction:column}
.mm-hosted{--mm-ground:var(--site-chrome-bg);--mm-fill:${mix('var(--site-gray-900)', 4)};
--mm-raised:${mix('var(--site-gray-900)', 8)};--mm-line:${mix('var(--site-gray-900)', 16)};
--mm-stroke:${mix('var(--site-gray-900)', 32)};--mm-dim:var(--site-gray-500);--mm-ink:var(--site-gray-900);
--mm-accent:var(--site-primary-600);--mm-route:${mix('var(--site-primary-600)', 45)};
--mm-wash:${mix('var(--site-primary-600)', 10)};--mm-id:var(--mm-stroke);--mm-edge-l:.6;
flex:1;min-height:0}
.dark .mm-hosted{--mm-edge-l:.72}
.mm-hosted .mm-deck{height:100%}
@media (max-width:980px){.mm-hosted .mm-viewport{padding-top:60px}}
html.mm-cards article.nextra-content>main,html.mm-cards .nextra-toc,html.mm-cards footer{display:none}
html.mm-cards{overflow:hidden}
html.mm-cards :has(>article.nextra-content){padding-right:0}
.nextra-toc>div{padding-top:3.75rem}
.mm-view-toggle{position:fixed;right:1.5rem;top:calc(var(--nextra-navbar-height) + .75rem);z-index:30;display:flex;gap:2px;padding:3px;
border:1px solid var(--site-gray-200);border-radius:999px;background:var(--site-chrome-bg);
box-shadow:0 4px 14px rgb(0 0 0/.12);font-size:.8125rem}
.mm-view-toggle button{padding:.3rem .85rem;border:0;border-radius:999px;background:none;
color:var(--site-gray-600);font:inherit;cursor:pointer}
.mm-view-toggle button[aria-pressed=true]{background:var(--site-primary-100);color:var(--site-primary-700);font-weight:600}`


let loaded = null

/** The deck's styles, script (`mndmap`) and the site's deck, loaded once from the assets folder. */
function load(assets) {
  if (!document.getElementById('mm-cards-css')) {
    document.head.append(Object.assign(document.createElement('link'),
      { id: 'mm-cards-css', rel: 'stylesheet', href: `${assets}/cards.css` }))
  }
  loaded ??= Promise.all([
    new Promise((done, fail) => document.head.append(Object.assign(document.createElement('script'),
      { src: `${assets}/runtime.js`, onload: () => done(window.mndmap), onerror: fail }))),
    fetch(`${assets}/site.json`).then(r => r.json()),
  ])
  return loaded
}

/** Every id shown in the article, above the top third of the window, in page order; the last
 *  that names a card is the one being read. */
function reading() {
  return [...document.querySelectorAll('article [id]')].filter(el => {
    const box = el.getBoundingClientRect()
    return box.height && box.top < innerHeight / 3
  }).map(el => el.id)
}

/** Where a site card is read: its page's url and heading. */
function place(id) {
  const [url, anchor = ''] = id.split('#')
  return { url, heading: anchor }
}

/** The address a card is shown at: its page's, else its folder's (the site's for the root). */
function address(id, hrefs) {
  const { url } = place(id)
  return hrefs[url] ?? (url === '/' ? '/' : `${url}/`)
}

/** Show `path` in the address bar and sidebar, keeping the page loaded. */
function show(path) {
  if (Router.asPath.split('#')[0] === path.split('#')[0]) return Promise.resolve()
  return Router.replace({ pathname: Router.pathname, query: Router.query }, path, { shallow: true, scroll: false })
}


export default function CardsView({ assets, page }) {
  const [on, setOn] = useState(false)
  const [body, setBody] = useState(null)
  const opening = useRef(null)
  const closing = useRef(null)
  const site = useRef(null)

  // The reader's last choice, once on the client
  useEffect(() => {
    setBody(document.body)
    setOn(localStorage.getItem(KEY) === 'cards')
  }, [])

  // On: the page hidden, the deck in the article column at this page's card (or the section being
  // read); links to pages outside the deck go through the router
  useEffect(() => {
    const article = document.querySelector('article.nextra-content')
    if (!on || !article) return
    const view = Object.assign(document.createElement('div'), { className: 'mm-cardsview' })
    const host = Object.assign(document.createElement('div'), { className: 'mm-hosted' })
    const stop = new AbortController()
    view.append(host)
    article.append(view)
    document.documentElement.classList.add('mm-cards')
    scrollTo(0, 0)
    load(assets).then(([mndmap, data]) => {
      site.current = data
      const read = opening.current ?? [decodeURIComponent(location.hash.slice(1))]
      const start = read.flatMap(id => [`${page}#${id}`, id]).findLast(id => data.cards[id]) ?? page
      const focused = id => show(`${address(id, data.hrefs)}#${id}`)
      if (!stop.signal.aborted) mndmap.mount(host, data, { start, signal: stop.signal, focused })
    })
    host.addEventListener('click', e => {
      const a = e.target.closest('a[href]')
      const to = a && new URL(a.getAttribute('href'), location.href)
      if (e.defaultPrevented || !a || a.dataset.card || a.getAttribute('target') || to.origin !== location.origin) return
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      if (a.dataset.read) leave(a.dataset.read)
      else Router.push(to.pathname + to.search + to.hash)
    })
    return () => {
      stop.abort()
      view.remove()
      document.documentElement.classList.remove('mm-cards')
    }
  }, [on, assets, page])

  // Back on this page: to the heading of the card that was in focus
  useEffect(() => {
    if (on || closing.current === null) return
    const id = closing.current
    closing.current = null
    const path = site.current?.hrefs?.[page] ?? location.pathname
    show(path).then(() => {
      history.replaceState(history.state, '', id ? `#${id}` : path)
      const mark = id && document.getElementById(id)
      if (mark) mark.scrollIntoView()
      else scrollTo(0, 0)
    })
  }, [on])

  /** Leave the cards for the page and heading of card `id`: another page through the router. */
  const leave = id => {
    const { url, heading } = place(id)
    const href = site.current?.hrefs?.[url]
    localStorage.setItem(KEY, 'page')
    // Back to this page's own address first, or the router takes the move for a change of hash
    const own = site.current?.hrefs?.[page] ?? location.pathname
    if (href && url !== page) return show(own).then(() => Router.push(heading ? `${href}#${heading}` : href))
    closing.current = url === page ? heading : ''
    setOn(false)
  }

  const choose = cards => {
    if (cards === on) return
    if (!cards) return leave(decodeURIComponent(location.hash.slice(1)) || page)
    opening.current = reading()
    localStorage.setItem(KEY, 'cards')
    setOn(true)
  }

  return <>
    <style dangerouslySetInnerHTML={{ __html: STYLE }} />
    {body && createPortal(
      <div className="mm-view-toggle" role="group" aria-label="View">
        <button aria-pressed={!on} onClick={() => choose(false)}>Page</button>
        <button aria-pressed={on} onClick={() => choose(true)}>Cards</button>
      </div>, body)}
  </>
}
