import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api'
import { cn, formatPrice } from '../lib/cn'
import { useCart, cartLine } from '../store/cart'
import { Reveal } from '../components/motion/Reveal'
import { SplitText } from '../components/motion/SplitText'
import { ProductImage } from '../components/art/ProductImage'
import { ProductCard } from '../components/ui/ProductCard'
import { Button } from '../components/ui/Button'
import { Stepper } from '../components/ui/Stepper'
import { Badge } from '../components/ui/Badge'
import { Icon } from '../components/ui/Icon'

export default function Product() {
  const { slug } = useParams()
  const { add, roomFor } = useCart()
  const [product, setProduct] = useState(null)
  const [related, setRelated] = useState([])
  const [error, setError] = useState(null)
  const [sizeId, setSizeId] = useState(null)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    let live = true
    setProduct(null)
    setError(null)
    api
      .getProduct(slug)
      .then((found) => {
        if (!live) return
        setProduct(found)
        setSizeId(found.sizes[0].id)
        setQty(1)
        return api.related(found).then((r) => live && setRelated(r))
      })
      .catch((e) => live && setError(e.message))
    return () => {
      live = false
    }
  }, [slug])

  if (error) {
    return (
      <div className="shell grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="text-h2">{error}</h1>
          <Button to="/menu" className="mt-8" icon="arrow">
            Back to the menu
          </Button>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="shell grid min-h-[70vh] place-items-center">
        <span className="eyebrow text-muted">Loading</span>
      </div>
    )
  }

  const size = product.sizes.find((s) => s.id === sizeId) ?? product.sizes[0]
  const unitPrice = product.price + size.delta

  const room = roomFor(product, size)
  const addToCart = () => add(cartLine(product, size, Math.min(qty, room)))

  return (
    <>
      <div className="shell pt-32 sm:pt-36">
        <Link
          to="/menu"
          className="group inline-flex items-center gap-2 text-[0.875rem] text-muted transition-colors hover:text-ink"
        >
          <Icon
            name="chevronLeft"
            className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5"
          />
          All items
        </Link>
      </div>

      <section className="shell grid gap-12 py-10 lg:grid-cols-2 lg:gap-16 lg:py-16">
        <Reveal y={20}>
          <div className="relative overflow-hidden rounded-card bg-ground-2 lg:sticky lg:top-28">
            <motion.div
              className="relative aspect-square"
              initial={{ scale: 0.97, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProductImage
                photo={product.photo}
                shape={product.shape}
                palette={product.palette}
                alt={product.name + '. ' + product.tagline}
                width={1000}
                priority
                rounded="rounded-none"
                className="h-full w-full"
              />
            </motion.div>
          </div>
        </Reveal>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">{product.category}</Badge>
            {product.featured ? <Badge>Signature</Badge> : null}
            {product.stock <= 8 ? <Badge tone="honey">Only {product.stock} left</Badge> : null}
          </div>

          <SplitText
            text={product.name}
            as="h1"
            inView={false}
            delay={0.1}
            className="mt-6 text-h2"
          />

          <p className="mt-4 text-lead text-ink/70">{product.tagline}</p>

          <Reveal delay={0.15}>
            <div className="mt-7 flex items-center gap-4 text-[0.875rem] text-muted">
              <span className="flex items-center gap-1.5">
                <Icon name="star" className="h-4 w-4 text-honey" strokeWidth={1.4} />
                <span className="tabular-nums">{product.rating.toFixed(1)}</span>
              </span>
              <span className="h-4 w-px bg-line" aria-hidden="true" />
              <span className="flex items-center gap-1.5">
                <Icon name="clock" className="h-4 w-4" />
                Out of the oven at {product.bakeTime}
              </span>
            </div>

            <p className="mt-8 text-[0.9375rem] leading-relaxed text-ink/70">
              {product.description}
            </p>

            {product.sizes.length > 1 ? (
              <fieldset className="mt-10">
                <legend className="eyebrow text-muted">Size</legend>
                <div className="mt-4 flex flex-wrap gap-3">
                  {product.sizes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSizeId(s.id)}
                      aria-pressed={s.id === sizeId}
                      className={cn(
                        'rounded-full border px-5 py-3 text-[0.875rem] transition-all duration-300',
                        s.id === sizeId
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line bg-paper hover:border-ink/40',
                      )}
                    >
                      {s.label}
                      {s.delta !== 0 ? (
                        <span className="ml-2 opacity-60">
                          {s.delta > 0 ? '+' : '-'}
                          {formatPrice(Math.abs(s.delta))}
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <div className="mt-10 border-t border-line pt-8">
              <div className="flex items-end justify-between gap-6">
                <div>
                  <p className="eyebrow text-muted">Price</p>
                  <p className="mt-2 text-h3 tabular-nums">{formatPrice(unitPrice * qty)}</p>
                </div>
                <Stepper
                  value={qty}
                  onChange={setQty}
                  max={Math.max(1, room)}
                  label="Quantity"
                />
              </div>
              {room <= qty ? (
                <p className="mt-3 text-[0.8125rem] text-muted" aria-live="polite">
                  {room <= 0
                    ? 'Every one we have left today is already in your cart.'
                    : 'That is all we have left today.'}
                </p>
              ) : null}

              <Button
                onClick={addToCart}
                disabled={room <= 0}
                variant="accent"
                size="lg"
                icon="cart"
                magnetic
                className="mt-6 w-full"
              >
                Add to cart
              </Button>
              <p className="mt-3 text-center text-[0.8125rem] text-muted">
                Choose pickup or delivery at checkout.
              </p>
            </div>

            {product.allergens.length > 0 ? (
              <div className="mt-10 rounded-card border border-line bg-paper/60 p-5">
                <p className="eyebrow text-muted">Contains</p>
                <p className="mt-3 text-[0.9375rem]">{product.allergens.join(', ')}</p>
                <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted">
                  Made in a kitchen that handles nuts, dairy, egg and gluten. Tell us at checkout if
                  that matters for your order.
                </p>
              </div>
            ) : null}
          </Reveal>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="band border-t border-line">
          <div className="shell">
            <SplitText text="Goes well *with*." className="text-h2" />
            <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, i) => (
                <Reveal as="li" key={item.id} delay={i * 0.08}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  )
}
