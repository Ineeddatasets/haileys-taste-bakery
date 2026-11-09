import { motion } from 'motion/react'
import { useReducedMotion } from '../../lib/useReducedMotion'

/** Entrance for a freshly mounted route. There is no exit half: the
 * router is not gated on an animation finishing. */
export function PageTransition({ children }) {
  const reduced = useReducedMotion()
  if (reduced) return <>{children}</>

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
