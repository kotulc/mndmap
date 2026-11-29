import { useTheme } from 'next-themes'
import { useState, useEffect } from 'react'
import siteConfig from '../site.config'
import { DEFAULT_THEME, THEME_MODES } from '../scripts/theme'


const LABELS = { light: 'Light', dark: 'Dark', neo: 'Neo', modern: 'Modern' }

const ICONS = {
  light: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="2" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="4.22" y1="4.22" x2="6.34" y2="6.34" />
      <line x1="17.66" y1="17.66" x2="19.78" y2="19.78" />
      <line x1="2" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="22" y2="12" />
      <line x1="4.22" y1="19.78" x2="6.34" y2="17.66" />
      <line x1="17.66" y1="6.34" x2="19.78" y2="4.22" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  neo: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
  modern: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M20 16A8 8 0 0 1 8 4a9 9 0 1 0 12 12Z M18 3v6 M15 6h6" />
    </svg>
  ),
}


export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  const current = THEME_MODES.includes(theme) ? theme : (siteConfig.theme.default ?? DEFAULT_THEME)
  const next = THEME_MODES[(THEME_MODES.indexOf(current) + 1) % THEME_MODES.length]

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="icon-link theme-toggle"
      aria-label={`Switch to ${LABELS[next]} theme. Current theme is ${LABELS[current]}.`}
      title={`${LABELS[current]} theme · Switch to ${LABELS[next]}`}
    >
      {ICONS[current]}
    </button>
  )
}
