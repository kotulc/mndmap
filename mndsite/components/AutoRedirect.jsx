/**
 * Client-side redirect for auto-generated index pages.
 * Uses Next.js router.replace() so basePath is handled automatically.
 */
import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'

const pageFilters = ['q', 'facet', 'tag', 'sort']

export default function AutoRedirect({ to, label, browse }) {
  const router = useRouter()
  useEffect(() => {
    if (!router.isReady || (typeof router.query.view === 'string' && router.query.view !== 'pages')) return
    if (!label) {
      router.replace({ pathname: to, hash: window.location.hash })
      return
    }
    const { query } = router
    const oldListing = browse && (query.view === 'pages' || pageFilters.some(key => query[key]))
    router.replace({ pathname: oldListing ? browse : to, query, hash: window.location.hash })
  }, [router, label, browse, to])
  return label ? <p><Link href={to}>{label}</Link></p> : null
}
