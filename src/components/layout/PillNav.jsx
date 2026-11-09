import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { cn } from '../../lib/cn'
import { useCart } from '../../store/cart'
import { Wordmark } from '../art/Wordmark'
import { Icon } from '../ui/Icon'
import { AccountMenu } from './AccountMenu'
import { MobileSheet } from './MobileSheet'

export const NAV_LINKS = [
  { to: '/menu', label: 'Menu' },
  { to: '/menu?category=bread', label: 'Bread' },
  { to: '/menu?category=cake', label: 'Cakes' },
  { to: '/orders', label: 'Track order' },
]

/**
 * The reference site's centred floating pill. It rides transparent over
 * the hero and picks up a solid ground once the page has scrolled past it.
 */
export function PillNav() {
  const [scrolled, setScrolled] = useState(false)
  const [offset, setOffset] = useState(12)
  const [sheetOpen, setSheetOpen] = useState(false)
  const { count, openCart } = useCart()
  const { pathname, search } = useLocation()

  const overHero = pathname === '/shop' && !scrolled

  useEffect(() => {
    // The announcement bar sits in normal flow above the nav. Ride below
    // it at rest, then close the gap as it scrolls away.
    const onScroll = () => {
      const y = window.scrollY
      const bar = document.getElementById('announcement')
      const barHeight = bar ? bar.offsetHeight : 0
      setScrolled(y > 80)
      setOffset(Math.max(12, barHeight + 12 - y))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    setSheetOpen(false)
  }, [pathname])

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
        style={{ top: offset }}
      >
        <motion.nav
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'pointer-events-auto flex items-center gap-1 rounded-full p-1.5 pl-5',
            'border backdrop-blur-xl transition-colors duration-500',
            overHero
              ? 'border-paper/20 bg-[#140D08]/35 text-paper'
              : 'border-ink/10 bg-paper/85 text-ink shadow-[0_10px_40px_-18px_rgba(27,21,18,0.45)]',
          )}
          aria-label="Primary"
        >
          <Link
            to="/shop"
            className="mr-2 text-[1.15rem] font-medium tracking-[-0.03em] transition-opacity hover:opacity-70"
            aria-label="Hailey's Taste Bakery, home"
          >
            <Wordmark />
          </Link>

          <ul className="hidden items-center md:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-block rounded-full px-3.5 py-2 text-[0.875rem] transition-colors duration-200',
                      overHero ? 'hover:bg-paper/15' : 'hover:bg-ink/6',
                      isActive && link.to === '/menu' && !search
                        ? 'opacity-100'
                        : 'opacity-75 hover:opacity-100',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={openCart}
            className={cn(
              'relative ml-1 inline-flex h-10 items-center gap-2 rounded-full px-4 text-[0.875rem] font-medium',
              'transition-colors duration-300',
              overHero
                ? 'bg-paper text-ink hover:bg-accent hover:text-paper'
                : 'bg-ink text-paper hover:bg-accent',
            )}
            aria-label={'Open cart, ' + count + ' item' + (count === 1 ? '' : 's')}
          >
            <Icon name="cart" className="h-4 w-4" />
            <span className="hidden sm:inline">Cart</span>
            <AnimatePresence>
              {count > 0 ? (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[0.6875rem] font-semibold text-paper"
                >
                  {count}
                </motion.span>
              ) : null}
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={cn(
              'grid h-10 w-10 place-items-center rounded-full transition-colors duration-300 md:hidden',
              overHero ? 'hover:bg-paper/15' : 'hover:bg-ink/6',
            )}
            aria-label="Open menu"
            aria-expanded={sheetOpen}
          >
            <Icon name="menu" />
          </button>

          <AccountMenu overHero={overHero} />
        </motion.nav>
      </div>

      <MobileSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  )
}
