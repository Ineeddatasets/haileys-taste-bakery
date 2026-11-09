import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import { motion, AnimatePresence } from 'motion/react'
import { useCart, DELIVERY_FEE, FREE_DELIVERY_OVER } from '../../store/cart'
import { useFocusTrap } from '../../lib/useFocusTrap'
import { formatPrice } from '../../lib/cn'
import { ProductThumb } from '../art/ProductImage'
import { PastryArt as EmptyArt } from '../art/PastryArt'
import { Button } from '../ui/Button'
import { Stepper } from '../ui/Stepper'
import { Icon } from '../ui/Icon'
import { LeavingOverlay } from '../motion/LeavingOverlay'

export function CartDrawer() {
  const { lines, isOpen, closeCart, setQty, remove, subtotal, count, lineKey, maxForLine } = useCart()
  const panel = useRef(null)
  const navigate = useNavigate()
  const { user } = useAuth()
  useFocusTrap(panel, isOpen, closeCart)

  const remaining = Math.max(0, FREE_DELIVERY_OVER - subtotal)
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_OVER) * 100)

  return (
    <AnimatePresence>
      {isOpen ? (
        <LeavingOverlay
          className="fixed inset-0 z-[70]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button
            type="button"
            className="absolute inset-0 h-full w-full bg-ink/50 backdrop-blur-sm"
            onClick={closeCart}
            aria-label="Close cart"
            tabIndex={-1}
          />

          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col bg-ground shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-line px-6 py-5">
              <div>
                <h2 className="text-h3">Your cart</h2>
                <p className="mt-1 text-[0.8125rem] text-muted">
                  {count} item{count === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="grid h-11 w-11 place-items-center rounded-full border border-ink/15 transition-colors hover:bg-ink hover:text-paper"
                aria-label="Close cart"
              >
                <Icon name="close" />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
                <EmptyArt shape="croissant" palette="cream" className="w-36 opacity-60" />
                <p className="text-lead text-muted">Nothing in here yet.</p>
                <Button
                  onClick={() => {
                    closeCart()
                    navigate('/menu')
                  }}
                  icon="arrow"
                >
                  Browse the menu
                </Button>
              </div>
            ) : (
              <>
                <div className="border-b border-line px-6 py-4">
                  <div className="flex items-baseline justify-between text-[0.8125rem]">
                    <span className="text-muted">
                      {remaining > 0
                        ? formatPrice(remaining) + ' to free delivery'
                        : 'Free delivery unlocked'}
                    </span>
                    <Icon name="truck" className="h-4 w-4 text-muted" />
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
                    <motion.div
                      className="h-full rounded-full bg-accent"
                      initial={false}
                      animate={{ width: progress + '%' }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                </div>

                <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {lines.map((line) => {
                      const key = lineKey(line)
                      return (
                        <motion.li
                          key={key}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="flex gap-4 py-5">
                            <ProductThumb
                              photo={line.photo}
                              shape={line.shape}
                              palette={line.palette}
                              alt={line.name}
                              className="h-20 w-20"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate font-medium tracking-[-0.01em]">
                                    {line.name}
                                  </p>
                                  <p className="mt-0.5 text-[0.8125rem] text-muted">
                                    {line.sizeLabel}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => remove(key)}
                                  className="shrink-0 text-muted transition-colors hover:text-accent"
                                  aria-label={'Remove ' + line.name}
                                >
                                  <Icon name="close" className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="mt-3 flex items-center justify-between gap-2">
                                <Stepper
                                  value={line.qty}
                                  onChange={(qty) => setQty(key, qty)}
                                  min={0}
                                  max={maxForLine(line)}
                                  label={line.name + ' quantity'}
                                />
                                <span className="text-[0.9375rem] font-medium tabular-nums">
                                  {formatPrice(line.unitPrice * line.qty)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>

                <footer className="border-t border-line bg-ground-2/60 px-6 py-5">
                  <dl className="space-y-2 text-[0.9375rem]">
                    <div className="flex justify-between">
                      <dt className="text-muted">Subtotal</dt>
                      <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Delivery, if chosen</dt>
                      <dd className="tabular-nums">
                        {remaining > 0 ? formatPrice(DELIVERY_FEE) : 'Free'}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    className="mt-5 w-full"
                    variant="accent"
                    size="lg"
                    icon="arrow"
                    onClick={() => {
                      closeCart()
                      // Guests sign in first and come straight back; the cart waits for them.
                      if (user) navigate('/checkout')
                      else navigate('/login', { state: { from: '/checkout' } })
                    }}
                  >
                    {user ? 'Checkout' : 'Sign in to check out'}
                  </Button>
                  <p className="mt-3 text-center text-[0.75rem] text-muted">
                    {user
                      ? 'Our kitchen sets your pickup or delivery time and texts it to you.'
                      : 'Ordering needs an account. Your cart is kept while you sign in.'}
                  </p>
                </footer>
              </>
            )}
          </motion.aside>
        </LeavingOverlay>
      ) : null}
    </AnimatePresence>
  )
}
