import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

/**
 * Pulls an element a few pixels toward the cursor while it is nearby.
 * Pointer-fine only, so touch devices never pay for the listener.
 */
export function useMagnetic(strength = 0.28, radius = 90) {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const node = ref.current
    // Every Button calls this hook; only the magnetic ones should
    // pay for a global pointermove listener.
    if (!node || reduced || strength <= 0) return undefined
    if (!window.matchMedia('(pointer: fine)').matches) return undefined

    let frame = 0

    const onMove = (event) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = node.getBoundingClientRect()
        const cx = box.left + box.width / 2
        const cy = box.top + box.height / 2
        const dx = event.clientX - cx
        const dy = event.clientY - cy
        const distance = Math.hypot(dx, dy)
        const reach = Math.max(box.width, box.height) / 2 + radius

        if (distance > reach) {
          node.style.transform = 'translate3d(0, 0, 0)'
          return
        }
        const falloff = 1 - distance / reach
        node.style.transform = `translate3d(${dx * strength * falloff}px, ${
          dy * strength * falloff
        }px, 0)`
      })
    }

    const onLeave = () => {
      cancelAnimationFrame(frame)
      node.style.transform = 'translate3d(0, 0, 0)'
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [strength, radius, reduced])

  return ref
}
