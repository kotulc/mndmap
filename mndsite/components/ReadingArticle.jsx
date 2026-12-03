import { Children, cloneElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useReadingSectionHighlight } from './ReadingSections'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function fragmentId(hash) {
  try { return decodeURIComponent(hash.slice(1)) }
  catch { return '' }
}

function cardId(node) {
  return node?.props?.['data-reading-id']
}

function cardIds(card) {
  return [cardId(card), ...Children.toArray(card.props.children).filter(cardId).flatMap(cardIds)]
}

function cardPath(card) {
  const path = []
  for (let node = card; node; node = node.parentElement.closest('[data-reading-card]')) {
    path.unshift(node.dataset.readingCard)
  }
  return path
}

function canAlignSection(anchor) {
  const root = document.scrollingElement
  const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
  const margin = parseFloat(getComputedStyle(anchor).scrollMarginTop) || 0
  const top = anchor.getBoundingClientRect().top + root.scrollTop - padding - margin
  return top <= root.scrollHeight - root.clientHeight + 1
}

export default function ReadingArticle({ children, summaries }) {
  const cards = Children.toArray(children).filter(cardId)
  const ids = cards.flatMap(cardIds)
  const article = useRef(null)
  const toolbar = useRef(null)
  const pendingScroll = useRef(null)
  const lastHash = useRef(null)
  const navigationTimer = useRef(null)
  const first = cardId(cards[0])
  const [current, setCurrent] = useState(first)
  const [open, setOpen] = useState(null)
  const [animatedCards, setAnimatedCards] = useState([])
  const expanded = open ?? (first ? [first] : [])
  const allOpen = expanded.length === ids.length
  const lastOpenIndex = ids.indexOf(expanded.at(-1))
  const nextCard = lastOpenIndex < 0 ? undefined : ids[lastOpenIndex + 1]
  const currentIndex = Math.max(0, cards.findIndex(card => cardId(card) === current))
  useReadingSectionHighlight(open, current)

  const finishNavigation = useCallback(() => {
    clearTimeout(navigationTimer.current)
    if (article.current) delete article.current.dataset.scrolling
  }, [])

  const startNavigation = useCallback(() => {
    finishNavigation()
    article.current.dataset.scrolling = ''
    navigationTimer.current = setTimeout(finishNavigation, 700)
  }, [finishNavigation])

  useBrowserLayoutEffect(() => {
    const pending = pendingScroll.current
    if (!pending || !open) return
    pendingScroll.current = null
    const { anchor, top, fromTop, smooth, waitForLayout } = pending
    const previousTop = top ?? fromTop
    if (previousTop !== undefined) {
      const delta = anchor.getBoundingClientRect().top - previousTop
      // Keep the clicked heading in place before the browser paints the new layout.
      if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' })
    }
    if (top === undefined) {
      const root = article.current
      let observer
      let settleTimer
      // Let the section open and any native fragment navigation finish first.
      const frame = requestAnimationFrame(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (anchor.tabIndex < 0 && !anchor.hasAttribute('tabindex')) anchor.tabIndex = -1
        anchor.focus({ preventScroll: true })
        startNavigation()

        function align() {
          observer?.disconnect()
          clearTimeout(settleTimer)
          if (!root.hasAttribute('data-scrolling')) return
          startNavigation()
          anchor.scrollIntoView({ block: 'start', behavior: smooth && !reduceMotion ? 'smooth' : 'instant' })
        }

        const card = anchor.closest('[data-reading-card][data-animate]')
        const duration = card && !reduceMotion
          ? parseFloat(getComputedStyle(card, '::details-content').transitionDuration) * 1000
          : 0
        if (waitForLayout && duration) {
          // Let cards above the heading collapse before choosing the scroll destination.
          settleTimer = setTimeout(align, duration)
        } else if (duration && !canAlignSection(anchor)) {
          // Near the bottom of the page, the opening card can create more scroll room.
          observer = new ResizeObserver(() => { if (canAlignSection(anchor)) align() })
          observer.observe(card)
          settleTimer = setTimeout(align, duration + 90)
        } else {
          align()
        }
      })
      return () => {
        cancelAnimationFrame(frame)
        observer?.disconnect()
        clearTimeout(settleTimer)
      }
    }
  }, [open, startNavigation])

  useBrowserLayoutEffect(() => {
    if (!first) return
    const root = article.current
    const defaultOpen = [first]

    function sectionFor(hash) {
      const target = document.getElementById(fragmentId(hash))
      const card = target?.closest('[data-reading-card]')
      if (!card || !root.contains(card)) return null
      return { path: cardPath(card), target }
    }

    function reveal(section) {
      setAnimatedCards([])
      setCurrent(section.path[0])
      setOpen(section.path)
    }

    function syncFragment() {
      const { hash } = window.location
      if (hash === lastHash.current) return
      lastHash.current = hash
      const section = sectionFor(hash)
      if (section) {
        pendingScroll.current = { anchor: section.target }
        reveal(section)
      } else if (!hash) {
        setAnimatedCards([])
        setCurrent(first)
        setOpen(defaultOpen)
      }
    }

    function onLink(event) {
      const link = event.target.closest?.('a[href]')
      if (event.defaultPrevented || !link || link.target || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return
      const section = sectionFor(url.hash)
      if (!section) return
      lastHash.current = url.hash
      startNavigation()
      pendingScroll.current = { anchor: section.target, smooth: true }
      // Commit the accordion before the browser resolves the fragment.
      flushSync(() => reveal(section))
    }

    let frame = 0
    function updateProgress() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (root.hasAttribute('data-scrolling')) return
        let visible = first
        const line = toolbar.current.getBoundingClientRect().bottom + 24
        for (const card of root.querySelectorAll('.reading-card-list > [data-reading-card]')) {
          if (card.getBoundingClientRect().top > line) break
          visible = card.dataset.readingCard
        }
        setCurrent(visible)
      })
    }

    syncFragment()
    setOpen(previous => previous ?? defaultOpen)
    document.addEventListener('click', onLink, true)
    window.addEventListener('hashchange', syncFragment)
    window.addEventListener('popstate', syncFragment)
    window.addEventListener('scroll', updateProgress, { passive: true })
    window.addEventListener('resize', updateProgress)
    window.addEventListener('wheel', finishNavigation, { passive: true })
    window.addEventListener('touchmove', finishNavigation, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      finishNavigation()
      document.removeEventListener('click', onLink, true)
      window.removeEventListener('hashchange', syncFragment)
      window.removeEventListener('popstate', syncFragment)
      window.removeEventListener('scroll', updateProgress)
      window.removeEventListener('resize', updateProgress)
      window.removeEventListener('wheel', finishNavigation)
      window.removeEventListener('touchmove', finishNavigation)
    }
  }, [first, finishNavigation, startNavigation])

  function toggleSummary(event, path, isOpen) {
    event.preventDefault()
    const id = path.at(-1)
    const closing = isOpen ? [] : expanded.filter(openId => !path.includes(openId))
    if (!isOpen) {
      const anchor = event.currentTarget
      const index = ids.indexOf(id)
      pendingScroll.current = {
        anchor,
        fromTop: anchor.getBoundingClientRect().top,
        smooth: true,
        waitForLayout: closing.some(openId => ids.indexOf(openId) < index),
      }
    }
    setAnimatedCards([...closing, id])
    setCurrent(path[0])
    setOpen(isOpen ? path.slice(0, -1) : path)
  }

  function setAll(expand) {
    const anchor = article.current.querySelectorAll('.reading-card-list > [data-reading-card] > summary')[currentIndex]
    const top = anchor.getBoundingClientRect().top
    const inset = toolbar.current.getBoundingClientRect().bottom + 12
    pendingScroll.current = { anchor, top: expand ? top : Math.max(top, inset) }
    setAnimatedCards([])
    setOpen(expand ? ids : [])
  }

  if (!cards.length) return children

  function renderCard(content, ancestors = []) {
    const id = cardId(content)
    const path = [...ancestors, id]
    const title = content.props['data-reading-title']
    const isOpen = expanded.includes(id)
    const preview = typeof summaries[id] === 'string' ? summaries[id] : ''
    const nested = ancestors.length > 0
    const body = cloneElement(content, {}, Children.map(content.props.children,
      node => cardId(node) ? renderCard(node, path) : node))
    return <details key={id} className={nested ? 'reading-card reading-subsection' : 'mnd-feed-entry reading-card'}
      data-reading-card={id} data-animate={animatedCards.includes(id) ? '' : undefined} open={isOpen}>
      <summary id={id} className="mnd-feed-summary" tabIndex={0} onClick={event => toggleSummary(event, path, isOpen)}>
        <span className="mnd-feed-info">
          <span className="reading-card-title">
            <span className="mnd-feed-title">{title}</span>
            {id === nextCard && <span className="reading-continue">[Continue reading]</span>}
          </span>
          {!isOpen && preview && <span className="mnd-feed-search-excerpt">{preview}</span>}
        </span>
        <span className="mnd-feed-chevron" aria-hidden="true" />
      </summary>
      <div className="reading-card-panel">
        {preview && <div className="mnd-feed-context"><p className="mnd-feed-excerpt">{preview}</p></div>}
        <div className="mnd-feed-body reading-card-body">{body}</div>
      </div>
    </details>
  }

  return <div ref={article} className="reading-article">
    <div ref={toolbar} className="reading-controls">
      <button type="button" onClick={() => setAll(!allOpen)} disabled={open === null}>
        {allOpen ? 'Collapse sections' : 'Expand sections'}
      </button>
    </div>
    <div className="mnd-feed reading-card-list">
      {cards.map(card => renderCard(card))}
    </div>
  </div>
}
