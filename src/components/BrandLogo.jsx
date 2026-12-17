import { brand } from '../data/content'

export default function BrandLogo({
  href,
  showName = true,
  short = false,
  className = '',
  imgSize = 44,
}) {
  const label = short ? brand.shortName : brand.name
  const content = (
    <>
      <img
        className="nav-logo-img"
        src={brand.logo}
        alt=""
        width={imgSize}
        height={imgSize}
        decoding="async"
        fetchPriority="high"
      />
      {showName ? <span className="nav-logo-text">{label}</span> : null}
    </>
  )

  if (href) {
    return (
      <a
        href={href}
        className={`nav-logo ${className}`.trim()}
        aria-label={`${brand.name} home`}
      >
        {content}
      </a>
    )
  }

  return (
    <span className={`nav-logo ${className}`.trim()} aria-label={brand.name}>
      {content}
    </span>
  )
}
