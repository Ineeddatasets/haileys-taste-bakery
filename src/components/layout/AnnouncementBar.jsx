import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Icon } from '../ui/Icon'

/** The thin dismissible strip the reference site runs above its nav. */
export function AnnouncementBar() {
  const [open, setOpen] = useState(true)

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          exit={{ height: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          id="announcement"
          className="relative z-[55] overflow-hidden bg-ink text-paper"
        >
          <div className="relative flex items-center justify-center gap-3 px-10 py-2.5 text-[0.8125rem]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <p className="text-center">
              Fresh batches from 6:00 AM.{' '}
              <Link to="/menu" className="underline underline-offset-4 hover:text-accent">
                Order ahead
              </Link>{' '}
              and skip the queue.
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-paper/15"
              aria-label="Dismiss announcement"
            >
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
