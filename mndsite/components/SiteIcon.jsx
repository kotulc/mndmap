import siteConfig from '../site.config'

export default function SiteIcon({ size, className }) {
  const { icon } = siteConfig
  if (!icon) return null

  const classes = [className, icon === '/assets/mnd.svg' && 'site-logo-monochrome'].filter(Boolean).join(' ')
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  return <img className={classes || undefined} src={basePath + icon} width={size} height={size} alt="" />
}
