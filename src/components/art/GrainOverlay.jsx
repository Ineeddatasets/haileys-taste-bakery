import { useId } from 'react'

/**
 * A tiled turbulence layer at low opacity. Large flat cream fields look
 * like default CSS without it; with it they read as paper.
 *
 * Each instance gets its own filter id. A fixed id was repeated up to five
 * times on the storefront page, which is invalid HTML and leaves every
 * overlay silently pointing at the first filter.
 */
export function GrainOverlay({ opacity = 0.28, className = '' }) {
  const id = 'grain' + useId().replace(/:/g, '')
  return (
    <svg
      aria-hidden="true"
      className={'pointer-events-none absolute inset-0 h-full w-full ' + className}
      style={{ opacity, mixBlendMode: 'multiply' }}
    >
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="4" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={'url(#' + id + ')'} />
    </svg>
  )
}
