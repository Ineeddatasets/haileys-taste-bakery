import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useReducedMotion } from '../../lib/useReducedMotion'

/**
 * Shifts a layer against the scroll direction. `speed` is the fraction
 * of the element's own height it travels across a full pass.
 */
export function Parallax({ children, speed = 0.2, className, scale = false }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 50}%`, `${-speed * 50}%`])
  const s = useTransform(scrollYProgress, [0, 0.5, 1], [1.08, 1, 1.08])

  if (reduced) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    )
  }

  return (
    <motion.div ref={ref} className={className} style={scale ? { y, scale: s } : { y }}>
      {children}
    </motion.div>
  )
}
