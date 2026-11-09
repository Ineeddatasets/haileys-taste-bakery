import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { cn, formatPrice } from '../../lib/cn'
import { useCart, cartLine } from '../../store/cart'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { ProductImage } from '../art/ProductImage'
import { Icon } from './Icon'

/**
 * One item on the menu. The art tilts and lifts on hover; the quick-add
 * button drops the default size straight into the cart without leaving
 * the grid.
 */
export function ProductCard({ product, className, compact = false, priority = false }) {
  const { add, roomFor } = useCart()
  const soldOut = roomFor(product, product.sizes[0]) <= 0
  const reduced = useReducedMotion()

  const quickAdd = (event) => {
    event.preventDefault()
    add(cartLine(product, product.sizes[0]))
  }

  const low = product.stock <= 8

  return (
    <motion.article
      className={cn('group relative', className)}
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        to={'/menu/' + product.slug}
        className="flex h-full flex-col rounded-card focus-visible:outline-none"
      >
        <div className="relative overflow-hidden rounded-card bg-ground-2">
          {/* A scrim rather than a glow: the badges and quick-add button sit
              on top of photography now and need their own contrast. */}
          <div
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-ink/25 via-transparent to-ink/30 opacity-70 transition-opacity duration-500 group-hover:opacity-90"
            aria-hidden="true"
          />
          <motion.div
            className="relative aspect-square w-full"
            whileHover={reduced ? undefined : { scale: 1.05 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <ProductImage
              photo={product.photo}
              shape={product.shape}
              palette={product.palette}
              alt={product.name + '. ' + product.tagline}
              width={600}
              priority={priority}
              rounded="rounded-none"
              className="h-full w-full"
            />
          </motion.div>

          {product.featured ? (
            <span className="eyebrow absolute left-4 top-4 z-20 rounded-full bg-ink px-3 py-1.5 text-paper">
              Signature
            </span>
          ) : null}
          {low ? (
            <span className="eyebrow absolute right-4 top-4 z-20 rounded-full bg-accent px-3 py-1.5 text-paper">
              {product.stock} left
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[1.0625rem] font-medium tracking-[-0.02em]">{product.name}</h3>
            <span className="shrink-0 text-[0.9375rem] tabular-nums text-ink/70">
              {formatPrice(product.price)}
            </span>
          </div>
          {!compact ? (
            <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">{product.tagline}</p>
          ) : null}
          <div className="mt-3 flex items-center gap-1.5 text-[0.8125rem] text-muted">
            <Icon name="star" className="h-3.5 w-3.5 text-honey" strokeWidth={1.4} />
            <span className="tabular-nums">{product.rating.toFixed(1)}</span>
            <span aria-hidden="true">&middot;</span>
            <span>Out at {product.bakeTime}</span>
          </div>
        </div>
      </Link>

      {/* A sibling of the link, laid over the photo. A button nested inside
          an <a> is invalid and is announced as part of the link. */}
      {soldOut ? null : (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 aspect-square">
          <button
            type="button"
            onClick={quickAdd}
            className={cn(
              'pointer-events-auto absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper text-ink shadow-lg',
              'translate-y-2 opacity-0 transition-all duration-300 hover:bg-accent hover:text-paper',
              'group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100',
            )}
            aria-label={'Add ' + product.name + ' to cart'}
          >
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </div>
      )}
    </motion.article>
  )
}
