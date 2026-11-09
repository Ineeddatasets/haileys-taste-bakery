import { useRef, useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from '../../lib/cn'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { useAuth } from '../../store/auth'
import { ROLES } from '../../api/mock/ops'
import { Wordmark } from '../art/Wordmark'
import { GrainOverlay } from '../art/GrainOverlay'
import { Icon } from '../ui/Icon'
import { LeavingOverlay } from '../motion/LeavingOverlay'

const POS = [
  { to: '/pos', label: 'Point of sale', icon: 'cart', end: true },
  { to: '/pos/sales', label: 'Sales history', icon: 'clock' },
]
const KITCHEN = [
  { to: '/staff', label: 'Inventory', icon: 'bag', end: true },
  { to: '/staff/prep', label: 'Prep queue', icon: 'wheat' },
]

const NAV = {
  cashier: POS,
  staff: KITCHEN,
  // The manager oversees the shop floor but does not run the till or the
  // bench, so their rail links to sales history and inventory, not the point
  // of sale or the prep queue.
  manager: [
    { to: '/admin', label: 'Dashboard', icon: 'spark', end: true },
    { to: '/admin/reports', label: 'Reports', icon: 'star' },
    { to: '/admin/products', label: 'Products', icon: 'bag' },
    { to: '/admin/employees', label: 'Employees', icon: 'user' },
    { group: 'Shop floor' },
    { to: '/pos/sales', label: 'Sales history', icon: 'clock' },
    { to: '/staff', label: 'Inventory', icon: 'bag', end: true },
  ],
}

function Rail({ links, user, onSignOut, onNavigate }) {
  return (
    <div className="relative flex h-full flex-col bg-ink text-paper">
      <GrainOverlay opacity={0.1} className="mix-blend-overlay" />

      <div className="relative px-6 pb-6 pt-7">
        <Link
          to="/"
          className="text-[1.35rem] font-medium tracking-[-0.04em]"
          aria-label="Hailey's Taste Bakery, home"
        >
          <Wordmark />
        </Link>
        <p className="eyebrow mt-3 text-paper/40">{ROLES[user.role]?.label} console</p>
      </div>

      <nav className="relative min-h-0 flex-1 overflow-y-auto px-3" aria-label="Console">
        <ul className="space-y-1">
          {links.map((link) =>
            link.group ? (
              <li key={link.group} className="eyebrow px-3.5 pb-1 pt-5 text-paper/35">
                {link.group}
              </li>
            ) : (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[0.9375rem] transition-colors duration-300',
                    isActive ? 'text-ink' : 'text-paper/65 hover:text-paper',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <motion.span
                        layoutId="rail-active"
                        className="absolute inset-0 rounded-xl bg-paper"
                        transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                      />
                    ) : null}
                    <Icon name={link.icon} className="relative h-[18px] w-[18px]" />
                    <span className="relative">{link.label}</span>
                  </>
                )}
              </NavLink>
            </li>
            ),
          )}
        </ul>
      </nav>

      <div className="relative border-t border-paper/12 p-4">
        <div className="flex items-center gap-3 px-2 py-2">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[0.8125rem] font-medium"
            aria-hidden="true"
          >
            {user.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.875rem]">{user.name}</p>
            <p className="truncate text-[0.75rem] text-paper/45">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-2 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.875rem] text-paper/65 transition-colors hover:bg-paper/10 hover:text-paper"
        >
          <Icon name="close" className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  )
}

/**
 * The frame the cashier, store staff and manager consoles share. A fixed ink
 * rail rather than the marketing site's floating pill: these are tools people
 * stand in front of for a whole shift, so navigation stays put.
 */
export function StaffShell({ title, subtitle, actions, children }) {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const drawer = useRef(null)
  useFocusTrap(drawer, open, () => setOpen(false))
  const navigate = useNavigate()
  const links = NAV[user.role] ?? []

  const handleSignOut = () => {
    signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-[100svh] lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-[100svh] lg:block">
        <Rail links={links} user={user} onSignOut={handleSignOut} />
      </aside>

      {/* mobile bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ground/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link
          to="/"
          className="text-[1.15rem] font-medium tracking-[-0.04em]"
          aria-label="Hailey's Taste Bakery, home"
        >
          <Wordmark />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-full border border-ink/15"
          aria-label="Open console menu"
        >
          <Icon name="menu" />
        </button>
      </div>

      <AnimatePresence>
        {open ? (
          <LeavingOverlay
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              className="absolute inset-0 h-full w-full bg-ink/50 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-label="Close console menu"
              tabIndex={-1}
            />
            <motion.div
              ref={drawer}
              role="dialog"
              aria-modal="true"
              aria-label="Console menu"
              className="absolute inset-y-0 left-0 w-[17rem]"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              <Rail
                links={links}
                user={user}
                onSignOut={handleSignOut}
                onNavigate={() => setOpen(false)}
              />
            </motion.div>
          </LeavingOverlay>
        ) : null}
      </AnimatePresence>

      <main className="min-w-0">
        <header className="border-b border-line px-5 py-7 sm:px-8 sm:py-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-h3">{title}</h1>
              {subtitle ? <p className="mt-2 text-[0.9375rem] text-muted">{subtitle}</p> : null}
            </div>
            {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
          </div>
        </header>
        <div className="px-5 py-7 sm:px-8 sm:py-9">{children}</div>
      </main>
    </div>
  )
}
