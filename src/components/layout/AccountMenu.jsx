import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { useAuth } from '../../store/auth'
import { ROLES } from '../../api/mock/ops'
import { useSignOut } from '../../lib/useSignOut'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'

function initialsOf(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function MenuLink({ to, icon, children }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.875rem] transition-colors duration-200 hover:bg-ink/6 focus-visible:bg-ink/6"
    >
      <Icon name={icon} className="h-[18px] w-[18px] text-muted" />
      {children}
    </Link>
  )
}

/**
 * The account button at the end of the storefront nav. Signed out it links to
 * the account page as before; signed in it opens a small menu with the
 * visitor's name, their pages, and a way to sign out.
 *
 * The menu has no exit animation on purpose: it unmounts the moment it
 * closes, so a stalled animation can never leave it hanging open.
 */
export function AccountMenu({ overHero }) {
  const { user } = useAuth()
  const signOutAndLeave = useSignOut()
  const { pathname } = useLocation()
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)
  const menuId = useId()

  const hover = overHero ? 'hover:bg-paper/15' : 'hover:bg-ink/6'

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return undefined

    const items = () => [...(root.current?.querySelectorAll('[role="menuitem"]') ?? [])]
    items()[0]?.focus()

    const onPointerDown = (event) => {
      if (root.current && !root.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      } else if (event.key === 'Tab') {
        setOpen(false)
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const list = items()
        const index = list.indexOf(document.activeElement)
        const step = event.key === 'ArrowDown' ? 1 : -1
        list[(index + step + list.length) % list.length]?.focus()
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!user) {
    return (
      <Link
        to="/account"
        className={cn(
          'hidden h-10 w-10 place-items-center rounded-full transition-colors duration-300 md:grid',
          hover,
        )}
        aria-label="Your account"
      >
        <Icon name="user" />
      </Link>
    )
  }

  const isCustomer = user.role === 'customer'

  return (
    <div ref={root} className="relative hidden md:block">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={'Account menu for ' + user.name}
        className={cn(
          'grid h-10 w-10 place-items-center rounded-full transition-colors duration-300',
          hover,
        )}
      >
        <span
          className={cn(
            'grid h-8 w-8 place-items-center rounded-full text-[0.75rem] font-semibold',
            overHero ? 'bg-paper text-ink' : 'bg-ink text-paper',
          )}
          aria-hidden="true"
        >
          {initialsOf(user.name)}
        </span>
      </button>

      {open ? (
        <motion.div
          id={menuId}
          role="menu"
          aria-label="Account"
          initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="absolute right-0 top-[calc(100%+0.75rem)] w-64 origin-top-right overflow-hidden rounded-card border border-line bg-paper text-ink shadow-[0_24px_60px_-24px_rgba(27,21,18,0.45)]"
        >
          <div className="border-b border-line px-4 py-3.5">
            <p className="truncate text-[0.9375rem] font-medium">{user.name}</p>
            <p className="truncate text-[0.8125rem] text-muted">{user.email}</p>
          </div>
          <div className="p-1.5">
            <MenuLink to={ROLES[user.role]?.home ?? '/'} icon={isCustomer ? 'bag' : 'spark'}>
              {isCustomer ? 'Your home' : 'Your console'}
            </MenuLink>
            <MenuLink to="/account" icon="clock">
              Your orders
            </MenuLink>
          </div>
          <div className="border-t border-line p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                signOutAndLeave()
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[0.875rem] font-medium text-accent transition-colors duration-200 hover:bg-accent/8 focus-visible:bg-accent/8"
            >
              <Icon name="signOut" className="h-[18px] w-[18px]" />
              Sign out
            </button>
          </div>
        </motion.div>
      ) : null}
    </div>
  )
}
