import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { api } from '../../api'
import { cn } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { ProductThumb } from '../../components/art/ProductImage'
import { Icon } from '../../components/ui/Icon'
import { ScheduleControl } from '../../components/ui/ScheduleControl'

const COLUMNS = [
  { id: 'received', label: 'Received' },
  { id: 'baking', label: 'In the oven' },
  { id: 'ready', label: 'Ready' },
  { id: 'transit', label: 'Out for delivery' },
]

const NEXT_LABEL = {
  baking: 'In the oven',
  ready: 'Ready',
  transit: 'Send out',
  complete: 'Hand over',
}

const REFRESH_MS = 20000

function timeAgo(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return minutes + ' min ago'
  const hours = Math.round(minutes / 60)
  return hours < 24 ? hours + ' hr ago' : Math.round(hours / 24) + ' d ago'
}

function Ticket({ order, busy, onMove, onScheduled }) {
  const next = order.stages[order.stageIndex + 1]
  const back = order.stageIndex > 0 ? order.stages[order.stageIndex - 1] : null

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn('rounded-card border border-line bg-paper p-4', busy && 'opacity-60')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-medium tabular-nums">{order.id}</p>
          <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{order.customer.name}</p>
        </div>
        <span
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.75rem]',
            order.fulfilment === 'delivery'
              ? 'border-ink/20 text-ink/70'
              : 'border-accent/35 text-accent',
          )}
        >
          <Icon name={order.fulfilment === 'delivery' ? 'truck' : 'bag'} className="h-3.5 w-3.5" />
          {order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}
        </span>
      </div>

      <ScheduleControl order={order} onSaved={onScheduled} className="mt-3" />

      <ul className="mt-4 space-y-2">
        {order.items.map((item) => (
          <li key={item.productId + ':' + item.sizeId} className="flex items-center gap-2.5">
            <ProductThumb
              photo={item.photo}
              shape={item.shape}
              palette={item.palette}
              alt=""
              className="h-8 w-8"
            />
            <span className="min-w-0 flex-1 truncate text-[0.8125rem]">
              {item.name}
              {item.sizeLabel && item.sizeLabel !== 'Single' ? (
                <span className="text-muted"> &middot; {item.sizeLabel}</span>
              ) : null}
            </span>
            <span className="shrink-0 text-[0.8125rem] tabular-nums text-muted">
              &times;{item.qty}
            </span>
          </li>
        ))}
      </ul>

      {order.notes ? (
        <p className="mt-3 rounded-lg bg-ground-2 px-3 py-2 text-[0.8125rem] text-ink/75">
          {order.notes}
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-[0.75rem] text-muted">{timeAgo(order.placedAt)}</span>
        <div className="flex gap-2">
          {back ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onMove(order, back.id)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-40"
              aria-label={'Move ' + order.id + ' back to ' + back.label.toLowerCase()}
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
          ) : null}
          {next ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onMove(order, next.id)}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-[0.8125rem] font-medium text-paper transition-colors hover:bg-accent disabled:opacity-40"
            >
              {NEXT_LABEL[next.id] ?? next.label}
              <Icon name="arrow" className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </motion.li>
  )
}

export default function PrepQueue() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)

  const load = useCallback(() => {
    api.orderQueue().then(
      (list) => {
        setOrders(list)
        setError(null)
      },
      (e) => setError(e.message),
    )
  }, [])

  // New online orders show up without anyone reloading the page.
  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const replace = (updated) =>
    setOrders((current) => current.map((o) => (o.id === updated.id ? updated : o)))

  const move = async (order, status) => {
    setBusy(order.id)
    setError(null)
    try {
      const updated = await api.setOrderStatus(order.id, status)
      setOrders((current) => current.map((o) => (o.id === updated.id ? updated : o)))
    } catch (e) {
      setError(e.message)
      load()
    } finally {
      setBusy(null)
    }
  }

  const list = orders ?? []
  const handedOver = list.filter((o) => o.status === 'complete')
  const open = list.length - handedOver.length
  const hasDelivery = list.some((o) => o.status === 'transit') ||
    list.some((o) => o.fulfilment === 'delivery' && o.status !== 'complete')
  const columns = hasDelivery ? COLUMNS : COLUMNS.slice(0, 3)

  return (
    <StaffShell
      title="Prep queue"
      subtitle="Set each new order's pickup or delivery time, then move the ticket along as each stage finishes."
      actions={
        <span className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-[0.875rem] text-muted">
          <Icon name="clock" className="h-4 w-4" />
          {orders ? open + ' open' : 'Loading'}
        </span>
      }
    >
      {error ? (
        <div className="mb-6 rounded-card border border-accent/30 bg-accent/5 p-4 text-[0.875rem] text-accent" role="alert">
          {error}
        </div>
      ) : null}

      <div className={cn('grid gap-5', hasDelivery ? 'lg:grid-cols-2 2xl:grid-cols-4' : 'lg:grid-cols-3')}>
        {columns.map((column) => {
          const inStage = list.filter((o) => o.status === column.id)
          return (
            <section key={column.id} className="min-w-0">
              <div className="flex items-baseline justify-between border-b border-line pb-3">
                <h2 className="text-[1.0625rem] font-medium">{column.label}</h2>
                <span className="text-[0.8125rem] tabular-nums text-muted">{inStage.length}</span>
              </div>
              {/* No AnimatePresence: an exit animation that stalls leaves the
                  ticket visible in its old column as well as its new one, and
                  a duplicated order on a prep board is worse than no fade. */}
              <ul className="mt-4 space-y-3">
                {inStage.map((order) => (
                  <Ticket
                    key={order.id}
                    order={order}
                    busy={busy === order.id}
                    onMove={move}
                    onScheduled={replace}
                  />
                ))}
              </ul>
              {orders && inStage.length === 0 ? (
                <p className="mt-4 rounded-card border border-dashed border-line py-10 text-center text-[0.875rem] text-muted">
                  Nothing here.
                </p>
              ) : null}
              {!orders && !error ? (
                <div className="mt-4 h-40 animate-pulse rounded-card bg-ground-2" />
              ) : null}
            </section>
          )
        })}
      </div>

      {handedOver.length > 0 ? (
        <section className="mt-10">
          <h2 className="eyebrow text-muted">Handed over today</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {handedOver.map((o) => (
              <li
                key={o.id}
                className="inline-flex items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[0.8125rem]"
              >
                <Icon name="check" className="h-3.5 w-3.5 text-accent" strokeWidth={2.4} />
                <span className="tabular-nums">{o.id}</span>
                <span className="text-muted">{o.customer.name}</span>
                <button
                  type="button"
                  disabled={busy === o.id}
                  onClick={() => move(o, o.stages[o.stageIndex - 1].id)}
                  className="text-muted underline underline-offset-2 transition-colors hover:text-ink"
                >
                  undo
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </StaffShell>
  )
}
