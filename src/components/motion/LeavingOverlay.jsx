import { motion, useIsPresent } from 'motion/react'

/**
 * The outer layer of a drawer or sheet, used as the direct child of
 * AnimatePresence.
 *
 * While it animates out it is inert: it takes no taps, clicks or focus. The
 * backdrop covers the whole screen, and during the exit fade (which can run
 * long on a busy device) it used to sit invisibly over the page and swallow
 * every tap. The presence flag flips the moment closing starts, so this does
 * not wait for the animation.
 */
export function LeavingOverlay({ style, ...props }) {
  const present = useIsPresent()
  return (
    <motion.div
      {...props}
      inert={present ? undefined : true}
      style={present ? style : { ...style, pointerEvents: 'none' }}
    />
  )
}
