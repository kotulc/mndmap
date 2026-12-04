import { useEffect } from 'react'

export function useReadingSectionHighlight(open, current) {
  useEffect(() => {
    if (!open?.length) return
    const openLinks = new Set(open.map(id => `#${id}`))
    const currentLink = `#${current}`
    const marked = [...document.querySelectorAll(
      '.nextra-toc > .nextra-scrollbar > ul a[href^="#"], .page-contents-panel .page-contents-list a',
    )]
      .filter(link => openLinks.has(link.getAttribute('href')))

    for (const link of marked) {
      link.setAttribute('data-reading-open', '')
      if (link.getAttribute('href') === currentLink) link.setAttribute('aria-current', 'location')
    }

    return () => {
      for (const link of marked) {
        link.removeAttribute('data-reading-open')
        link.removeAttribute('aria-current')
      }
    }
  }, [open, current])
}
