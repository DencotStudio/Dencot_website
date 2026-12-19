import { useEffect } from 'react'

export default function LiquidFilters() {
  useEffect(() => {
    const chromium = navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium')
      || /Chrome|Chromium|Edg\//.test(navigator.userAgent)
    // The SVG refraction re-filters the page behind the fixed nav on every
    // scroll frame; phones keep the plain blur glass instead.
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (chromium && finePointer) document.documentElement.classList.add('lg-refract')
  }, [])

  return (
    <svg
      className="liquid-filters"
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'absolute', overflow: 'hidden' }}
    >
      <defs>
        <filter id="liquid-glass" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.016" numOctaves="1" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
        </filter>

        <filter id="liquid-soft" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.014" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="10" xChannelSelector="R" yChannelSelector="G" />
        </filter>

        {/* Living liquid warp for nav backdrop (Chromium backdrop-filter: url()) */}
        <filter
          id="nav-liquid"
          x="-12%"
          y="-80%"
          width="124%"
          height="260%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.009 0.022"
            numOctaves="3"
            seed="4"
            result="ripple"
          >
            <animate
              attributeName="baseFrequency"
              values="0.009 0.022;0.013 0.032;0.008 0.018;0.009 0.022"
              dur="7s"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="ripple"
            scale="48"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}
