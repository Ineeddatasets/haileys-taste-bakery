import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api'
import { cn, formatPrice } from '../lib/cn'
import { useReducedMotion } from '../lib/useReducedMotion'
import { ProductThumb } from '../components/art/ProductImage'
import { GrainOverlay } from '../components/art/GrainOverlay'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Icon } from '../components/ui/Icon'

function Lookup() {
  const [reference, setReference] = useState('')
  const [recent, setRecent] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    api.listOrders().then(setRecent)
  }, [])

  return (
    <div className="shell min-h-[70vh] pb-24 pt-36 sm:pt-44">
      <h1 className="text-h2 max-w-[14ch]">Track your order.</h1>
      <p className="mt-6 max-w-md text-lead text-ink/70">
        Enter the reference from your confirmation email, or pick one of your recent orders.
      </p>

      <form
        className="mt-10 flex max-w-md flex-col gap-4 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          if (reference.trim()) navigate('/orders/' + reference.trim().toUpperCase())
        }}
      >
        <Field
          label="Order reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="HTB-000000"
          className="flex-1"
        />
        <Button type="submit" size="lg" icon="arrow">
          Track
        </Button>
      </form>

      {recent.length > 0 ? (
        <div className="mt-16">
          <h2 className="eyebrow text-muted">Recent orders</h2>
          <ul className="mt-5 max-w-2xl divide-y divide-line border-y border-line">
            {recent.map((order) => (
              <li key={order.id}>
                <button
                  type="button"
                  onClick={() => navigate('/orders/' + order.id)}
                  className="group flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span>
                    <span className="block font-medium tabular-nums">{order.id}</span>
                    <span className="mt-1 block text-[0.875rem] text-muted">
                      {order.items.length} item{order.items.length === 1 ? '' : 's'} &middot;{' '}
                      {formatPrice(order.total)}
                    </span>
                  </span>
                  <Icon
                    name="arrow"
                    className="h-5 w-5 text-muted transition-all duration-300 group-hover:translate-x-1 group-hover:text-ink"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export default function OrderTracking() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!id) return undefined
    let live = true
    const load = () =>
      api
        .getOrder(id)
        .then((o) => live && setOrder(o))
        .catch((e) => live && setError(e.message))
    load()
    // The mock advances the order through its stages on a timer; poll so
    // the timeline moves while the page is open.
    const timer = setInterval(load, 5000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [id])

  if (!id) return <Lookup />

  if (error) {
    return (
      <div className="shell grid min-h-[70vh] place-items-center text-center">
        <div>
          <h1 className="text-h2">{error}</h1>
          <Button to="/orders" className="mt-8" icon="arrow">
            Try another reference
          </Button>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="shell grid min-h-[70vh] place-items-center">
        <span className="eyebrow text-muted">Finding your order</span>
      </div>
    )
  }

  const current = order.stages[order.stageIndex]
  const done = order.stageIndex >= order.stages.length - 1

  return (
    <>
      <header className="relative overflow-hidden bg-ink pb-16 pt-36 text-paper sm:pb-20 sm:pt-44">
        <GrainOverlay opacity={0.1} className="mix-blend-overlay" />
        <div
          className="pointer-events-none absolute -left-32 top-0 h-[34rem] w-[34rem] rounded-full blur-[120px]"
          style={{ background: 'radial-gradient(circle, rgba(200,69,47,0.4), transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="shell relative">
          <p className="eyebrow mb-5 text-paper/45">Order {order.id}</p>
          <h1 className="text-h2 max-w-[16ch]">{current.label}</h1>
          <p className="mt-5 max-w-md text-lead text-paper/65">{current.blurb}</p>

          <div className="mt-10 flex flex-wrap gap-x-10 gap-y-5 border-t border-paper/20 pt-7">
            <div>
              <p className="eyebrow text-paper/45">
                {order.fulfilment === 'delivery' ? 'Delivery time' : 'Pickup time'}
              </p>
              {order.slot ? (
                <p className="mt-2 text-[1.0625rem] tabular-nums">{order.slot}</p>
              ) : order.status === 'cancelled' ? (
                <p className="mt-2 text-[1.0625rem]">Not scheduled</p>
              ) : (
                <p className="mt-2 max-w-[18rem] text-[0.9375rem] text-paper/80">
                  Our kitchen is scheduling it. We will email and text you the time.
                </p>
              )}
            </div>
            <div>
              <p className="eyebrow text-paper/45">Total</p>
              <p className="mt-2 text-[1.0625rem] tabular-nums">{formatPrice(order.total)}</p>
            </div>
            <div>
              <p className="eyebrow text-paper/45">Payment</p>
              <p className="mt-2 text-[1.0625rem]">{order.payment}</p>
            </div>
          </div>
        </div>
      </header>

      <section className="shell grid gap-14 py-16 lg:grid-cols-[1fr_20rem] lg:gap-16 sm:py-20">
        <ol className="relative">
          {order.stages.map((stage, i) => {
            const reached = i <= order.stageIndex
            const active = i === order.stageIndex && !done
            return (
              <li key={stage.id} className="relative flex gap-5 pb-10 last:pb-0">
                {i < order.stages.length - 1 ? (
                  <span
                    className="absolute left-[15px] top-8 h-full w-0.5 bg-line"
                    aria-hidden="true"
                  >
                    <motion.span
                      className="block w-full bg-accent"
                      initial={{ height: 0 }}
                      animate={{ height: i < order.stageIndex ? '100%' : '0%' }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                ) : null}

                <span
                  className={cn(
                    'relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition-colors duration-500',
                    reached
                      ? 'border-accent bg-accent text-paper'
                      : 'border-line bg-ground text-muted',
                  )}
                >
                  {reached ? <Icon name="check" className="h-4 w-4" strokeWidth={2.6} /> : null}
                  {active && !reduced ? (
                    <motion.span
                      className="absolute inset-0 rounded-full border-2 border-accent"
                      animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                    />
                  ) : null}
                </span>

                <div className="pt-0.5">
                  <h2
                    className={cn(
                      'text-[1.125rem] tracking-[-0.02em] transition-colors duration-500',
                      reached ? 'text-ink' : 'text-muted',
                    )}
                  >
                    {stage.label}
                  </h2>
                  <p className="mt-1.5 max-w-md text-[0.9375rem] leading-relaxed text-ink/60">
                    {stage.blurb}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-card border border-line bg-paper/70 p-6">
            <h2 className="eyebrow text-muted">In this order</h2>
            <ul className="mt-5 space-y-4">
              {order.items.map((line, i) => (
                <li key={i} className="flex items-center gap-3">
                  <ProductThumb
                    photo={line.photo}
                    shape={line.shape}
                    palette={line.palette}
                    alt={line.name}
                    className="h-12 w-12"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.875rem] font-medium">{line.name}</p>
                    <p className="text-[0.8125rem] text-muted">
                      {line.sizeLabel} &middot; {line.qty}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Button to="/menu" variant="outline" className="mt-6 w-full" icon="arrow">
              Order again
            </Button>
          </div>
        </aside>
      </section>
    </>
  )
}
