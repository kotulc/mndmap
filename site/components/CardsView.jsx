/**
 * Cards view: switches a page between its text and its deck of cards. mndmap's build puts it atop
 * every page; this is mndsite's side of the deck. The deck takes the site's colours and font, fills
 * the article column in place of the page's text and contents, opens at the heading being read,
 * and closes to the heading of the card in focus. The reader's choice holds across pages.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Router from 'next/router'


const KEY = 'mndmap-view'

// The deck's colours from the site's: neutrals mixed from the page and its text, the accent its primary
const mix = (ink, k) => `color-mix(in oklab,${ink} ${k}%,var(--site-chrome-bg))`
const STYLE = `
.mm-hosted{--mm-ground:var(--site-chrome-bg);--mm-fill:${mix('var(--site-gray-900)', 4)};
--mm-raised:${mix('var(--site-gray-900)', 8)};--mm-line:${mix('var(--site-gray-900)', 16)};
--mm-stroke:${mix('var(--site-gray-900)', 32)};--mm-dim:var(--site-gray-500);--mm-ink:var(--site-gray-900);
--mm-accent:var(--site-primary-600);--mm-route:${mix('var(--site-primary-600)', 45)};
--mm-wash:${mix('var(--site-primary-600)', 10)};--mm-id:var(--mm-stroke);--mm-edge-l:.6;
flex:1;min-width:0;position:sticky;top:var(--nextra-navbar-height);height:calc(100vh - var(--nextra-navbar-height))}
.dark .mm-hosted{--mm-edge-l:.72}
.mm-hosted .mm-deck{height:100%}
html.mm-cards article.nextra-content>main,html.mm-cards .nextra-toc{display:none}
html.mm-cards :has(>article.nextra-content){padding-right:0}
.nextra-toc>div{padding-top:3.75rem}
.mm-view-toggle{position:fixed;right:1.5rem;top:calc(var(--nextra-navbar-height) + .75rem);z-index:30;display:flex;gap:2px;padding:3px;
border:1px solid var(--site-gray-200);border-radius:999px;background:var(--site-chrome-bg);
box-shadow:0 4px 14px rgb(0 0 0/.12);font-size:.8125rem}
.mm-view-toggle button{padding:.3rem .85rem;border:0;border-radius:999px;background:none;
color:var(--site-gray-600);font:inherit;cursor:pointer}
.mm-view-toggle button[aria-pressed=true]{background:var(--site-primary-100);color:var(--site-primary-700);font-weight:600}`


let runtime = null

/** The deck's styles and script, loaded once from the assets folder; resolves to `mndmap`. */
function load(assets) {
  if (!document.getElementById('mm-cards-css')) {
    document.head.append(Object.assign(document.createElement('link'),
      { id: 'mm-cards-css', rel: 'stylesheet', href: `${assets}/cards.css` }))
  }
  runtime ??= new Promise((done, fail) => document.head.append(Object.assign(document.createElement('script'),
    { src: `${assets}/runtime.js`, onload: () => done(window.mndmap), onerror: fail })))
  return runtime
}

/** Every id shown in the article, above the top third of the window, in page order; the last
 *  that names a card is the one being read. */
function reading() {
  return [...document.querySelectorAll('article [id]')].filter(el => {
    const box = el.getBoundingClientRect()
    return box.height && box.top < innerHeight / 3
  }).map(el => el.id)
}


export default function CardsView({ assets, deck }) {
  const [on, setOn] = useState(false)
  const [body, setBody] = useState(null)
  const opening = useRef(null)
  const closing = useRef(null)

  // The reader's last choice, once on the client
  useEffect(() => {
    setBody(document.body)
    setOn(localStorage.getItem(KEY) === 'cards')
  }, [])

  // On: the page hidden, the deck in the article column; links to other pages go through the router
  useEffect(() => {
    const article = document.querySelector('article.nextra-content')
    if (!on || !article) return
    const host = Object.assign(document.createElement('div'), { className: 'mm-hosted' })
    const stop = new AbortController()
    article.append(host)
    document.documentElement.classList.add('mm-cards')
    scrollTo(0, 0)
    Promise.all([load(assets), fetch(`${assets}/cards/${deck}.json`).then(r => r.json())])
      .then(([mndmap, data]) => {
        const read = opening.current
        const start = read && (read.findLast(id => data.cards[id]) ?? data.root)
        if (!stop.signal.aborted) mndmap.mount(host, data, { start, signal: stop.signal })
      })
    host.addEventListener('click', e => {
      const a = e.target.closest('a[href]')
      if (e.defaultPrevented || !a || a.dataset.card || a.target || a.origin !== location.origin) return
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      Router.push(a.pathname + a.search + a.hash)
    })
    return () => {
      stop.abort()
      host.remove()
      document.documentElement.classList.remove('mm-cards')
    }
  }, [on, assets, deck])

  // Off: back to the heading of the card that was in focus (a part's is its card's)
  useEffect(() => {
    if (on || closing.current === null) return
    const id = closing.current
    closing.current = null
    history.replaceState(history.state, '', id ? `#${id}` : location.pathname)
    const mark = id && document.getElementById(id)
    if (mark) mark.scrollIntoView()
    else scrollTo(0, 0)
  }, [on])

  const choose = cards => {
    if (cards === on) return
    if (cards) opening.current = reading()
    else closing.current = decodeURIComponent(location.hash.slice(1)).split('.')[0]
    localStorage.setItem(KEY, cards ? 'cards' : 'page')
    setOn(cards)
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
