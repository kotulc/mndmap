import { Head, Html, Main, NextScript } from 'next/document'
import siteConfig from '../site.config'
import { DEFAULT_THEME, THEME_MODES } from '../scripts/theme'

// next-themes sets data-theme before the first paint. Nextra's dark styles use a class.
const initTheme = `(() => {
  const modes = ${JSON.stringify(THEME_MODES)};
  try {
    const saved = localStorage.getItem('theme');
    if (saved && !modes.includes(saved)) localStorage.removeItem('theme');
  } catch {}
  const root = document.documentElement;
  const sync = () => root.classList.toggle('dark', modes.includes(root.dataset.theme) && root.dataset.theme !== 'light');
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  sync();
})();`

export default function Document() {
  const icon = siteConfig.icon
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  const defaultTheme = siteConfig.theme.default ?? DEFAULT_THEME
  return (
    <Html suppressHydrationWarning data-theme={defaultTheme} className={defaultTheme === 'light' ? undefined : 'dark'}
      data-chrome-navbar={siteConfig.theme.navbar || undefined}
      data-chrome-footer={siteConfig.theme.footer || undefined}>
      <Head>
        <script dangerouslySetInnerHTML={{ __html: initTheme }} />
        {icon && <link rel="icon" href={basePath + icon} />}
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
