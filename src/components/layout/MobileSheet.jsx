import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { useAuth } from '../../store/auth'
import { useSignOut } from '../../lib/useSignOut'
import { Wordmark } from '../art/Wordmark'
import { Icon } from '../ui/Icon'
import { LeavingOverlay } from '../motion/LeavingOverlay'

const SHEET_LINKS = [
  { to: '/menu', label: 'Menu' },
  { to: '/menu?category=bread', label: 'Bread' },
  { to: '/menu?category=pastry', label: 'Pastry' },
  { to: '/menu?category=cake', label: 'Cakes' },
  { to: '/menu?category=drink', label: 'Drinks' },
  { to: '/orders', label: 'Track order' },
  { to: '/account', label: 'Account' },
]

export function MobileSheet({ open, onClose }) {
  const panel = useRef(null)
  const { user } = useAuth()
  const signOutAndLeave = useSignOut()
  useFocusTrap(panel, open, onClose)

  const links =
    user?.role === 'customer' ? [{ to: '/home', label: 'Your home' }, ...SHEET_LINKS] : SHEET_LINKS

  return (
    <AnimatePresence>
      {open ? (
        <LeavingOverlay
          className="fixed inset-0 z-[60] md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-ink/45 backdrop-blur-sm"
            onClick={onClose}
            aria-label="Close menu"
            tabIndex={-1}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative flex max-h-[92vh] flex-col overflow-y-auto rounded-b-3xl bg-ground px-6 pb-10 pt-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[1.15rem] font-medium tracking-[-0.03em]">
                <Wordmark />
              </span>
              <button
                type="button"
                onClick={onClose}
                className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 transition-colors hover:bg-ink hover:text-paper"
                aria-label="Close menu"
              >
                <Icon name="close" />
              </button>
            </div>

            <ul className="mt-8 flex flex-col">
              {links.map((link, i) => (
                <motion.li
                  key={link.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 + i * 0.04, duration: 0.4 }}
                  className="border-b border-line/70"
                >
                  <Link
                    to={link.to}
                    onClick={onClose}
                    className="flex items-center justify-between py-4 text-h3 tracking-[-0.03em]"
                  >
                    {link.label}
                    <Icon name="arrowUpRight" className="h-5 w-5 text-muted" />
                  </Link>
                </motion.li>
              ))}
            </ul>

            {/* Phones have no account button in the nav, so signing out lives here. */}
            {user ? (
              <div className="mt-8 flex items-center justify-between gap-4 rounded-card border border-line bg-paper p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{user.name}</p>
                  <p className="truncate text-[0.8125rem] text-muted">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    signOutAndLeave()
                  }}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-accent/40 px-4 text-[0.875rem] font-medium text-accent transition-colors hover:bg-accent hover:text-paper"
                >
                  <Icon name="signOut" className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            ) : null}

            <p className="mt-8 text-[0.875rem] leading-relaxed text-muted">
              Open daily from 6:00 AM. Last bake leaves the oven at 4:00 PM.
            </p>
          </motion.div>
        </LeavingOverlay>
      ) : null}
    </AnimatePresence>
  )
}
