import { useEffect } from 'react'
import Lenis from 'lenis'
import { useReducedMotion } from './useReducedMotion'

let instance = null

export function getLenis() {
  return instance
}

/**
 * Mounts Lenis once for the whole app and keeps it in step with the
 * browser's paint loop. Skipped entirely under reduced motion, which
 * hands scrolling back to the platform.
 */
export function useLenis() {
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return undefined

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    })
    instance = lenis

    let frame
    const raf = (time) => {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    }
    frame = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
      instance = null
    }
  }, [reduced])
}

export function scrollToId(id) {
  const target = document.getElementById(id)
  if (!target) return
  if (instance) instance.scrollTo(target, { offset: -96 })
  else target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
