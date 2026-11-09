import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { STATUS_META } from '../../api/mock/ops'
import { CATEGORIES } from '../../api/mock/products'
import { api } from '../../api'
import { cn } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { ProductThumb } from '../../components/art/ProductImage'
import { Meter } from '../../components/charts/BarList'
import { STATUS } from '../../components/charts/tokens'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'

function StatusChip({ status }) {
  const meta = STATUS_META[status]
  const color = STATUS[meta.tone === 'warning' ? 'warning' : meta.tone]
  const icon = status === 'good' ? 'check' : status === 'low' ? 'clock' : 'spark'
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.75rem] whitespace-nowrap"
      style={{ borderColor: color + '55', color }}
    >
      <Icon name={icon} className="h-3.5 w-3.5" strokeWidth={2} />
      {meta.label}
    </span>
  )
}

/** How much one tap moves an ingredient: a tray of eggs, a kilo, a litre. */
const STEP = { pcs: 30, kg: 1, L: 1 }

function formatAmount(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

/** Flour, butter and the rest: what the kitchen bakes from, tracked apart from the shelf. */
function Ingredients() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [rowError, setRowError] = useState(null)

  const load = useCallback(() => {
    setError(null)
    api.ingredients().then(setItems, (e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const adjust = async (item, change) => {
    setBusy(item.id)
    setRowError(null)
    try {
      const updated = await api.adjustIngredient(item.id, change)
      setItems((current) => current.map((i) => (i.id === item.id ? updated : i)))
    } catch (e) {
      setRowError({ id: item.id, message: e.message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="mt-14" aria-labelledby="ingredients-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="ingredients-heading" className="text-[1.375rem] tracking-[-0.02em]">
            Ingredients
          </h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            The pantry behind the shelf. Log a delivery or what the morning bake used.
          </p>
        </div>
        <Button variant="outline" onClick={load} aria-label="Refresh ingredient counts">
          Refresh
        </Button>
      </div>

      {error ? (
        <div className="mt-5 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items === null && !error
          ? Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="h-36 animate-pulse rounded-card bg-ground-2" />
            ))
          : null}
        {(items ?? []).map((item) => {
          const step = STEP[item.unit] ?? 1
          return (
            <li key={item.id} className="rounded-card border border-line bg-paper p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[0.9375rem]">{item.name}</p>
                  <p className="mt-0.5 text-[0.75rem] text-muted">
                    par {formatAmount(item.par)} {item.unit}
                  </p>
                </div>
                <StatusChip status={item.status} />
              </div>
              <Meter
                value={item.onHand}
                limit={item.par || 1}
                status={item.status}
                label={Math.round((item.onHand / (item.par || 1)) * 100) + '% of par'}
                className="mt-4"
              />
              <div className="mt-4 flex items-center justify-between gap-3">
                <p>
                  <span className="text-[1.25rem] tabular-nums">{formatAmount(item.onHand)}</span>
                  <span className="ml-1 text-[0.75rem] text-muted">{item.unit}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjust(item, -step)}
                    disabled={item.onHand < step || busy === item.id}
                    className="rounded-full border border-line px-3 py-2 text-[0.75rem] tabular-nums transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-30"
                    aria-label={'Use ' + step + ' ' + item.unit + ' of ' + item.name}
                  >
                    &minus;{step} {item.unit}
                  </button>
                  <button
                    type="button"
                    onClick={() => adjust(item, step)}
                    disabled={busy === item.id}
                    className="rounded-full border border-line px-3 py-2 text-[0.75rem] tabular-nums transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-30"
                    aria-label={'Receive ' + step + ' ' + item.unit + ' of ' + item.name}
                  >
                    +{step} {item.unit}
                  </button>
                </div>
              </div>
              {rowError?.id === item.id ? (
                <p className="mt-2 text-[0.75rem] text-accent" role="alert">{rowError.message}</p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Inventory() {
  const [rows, setRows] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [category, setCategory] = useState('all')
  const [onlyLow, setOnlyLow] = useState(false)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(null)
  const [rowError, setRowError] = useState(null)

  const load = useCallback(() => {
    setLoadError(null)
    api.inventory().then(setRows, (e) => setLoadError(e.message))
  }, [])
  useEffect(load, [load])

  const visible = useMemo(
    () =>
      (rows ?? []).filter((r) => {
        if (category !== 'all' && r.category !== category) return false
        if (onlyLow && r.status === 'good') return false
        return true
      }),
    [rows, category, onlyLow],
  )

  const counts = useMemo(() => {
    const out = { good: 0, low: 0, critical: 0 }
    ;(rows ?? []).forEach((r) => {
      out[r.status] += 1
    })
    return out
  }, [rows])

  /** Saves one change and swaps in the row the server sends back. */
  const run = async (id, action) => {
    setBusy(id)
    setRowError(null)
    try {
      const updated = await action()
      setRows((current) => current.map((r) => (r.id === id ? updated : r)))
      setSaved(id)
      window.setTimeout(() => setSaved((s) => (s === id ? null : s)), 1400)
    } catch (e) {
      setRowError({ id, message: e.message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <StaffShell
      title="Inventory"
      subtitle="Stock on hand against the par level we want to open with each morning."
      actions={
        <>
          <Button variant="outline" onClick={load} aria-label="Refresh stock counts">
            Refresh
          </Button>
          <Button
            variant={onlyLow ? 'solid' : 'outline'}
            onClick={() => setOnlyLow((v) => !v)}
            aria-pressed={onlyLow}
          >
            {onlyLow ? 'Showing shortfalls' : 'Show shortfalls only'}
          </Button>
        </>
      }
    >
      {loadError ? (
        <div className="mb-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {loadError}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      {/* status summary: reserved status colours, each with an icon and a word */}
      <ul className="grid gap-3 sm:grid-cols-3">
        {['good', 'low', 'critical'].map((key) => (
          <li key={key} className="rounded-card border border-line bg-paper p-5">
            <StatusChip status={key} />
            <p className="mt-3 text-[1.75rem] leading-none tabular-nums">
              {rows ? counts[key] : '-'}
            </p>
            <p className="mt-1.5 text-[0.8125rem] text-muted">
              {counts[key] === 1 ? 'item' : 'items'} of {rows?.length ?? 0}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-1">
        {CATEGORIES.map((c) => {
          const active = c.id === category
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={active}
              className={cn(
                'relative rounded-full px-4 py-2.5 text-[0.875rem] transition-colors duration-300',
                active ? 'text-paper' : 'text-ink/60 hover:text-ink',
              )}
            >
              {active ? (
                <motion.span
                  layoutId="inv-category"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
              ) : null}
              <span className="relative">{c.label}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 overflow-x-auto rounded-card border border-line bg-paper">
        <table className="w-full min-w-[46rem] text-left">
          <caption className="sr-only">
            Inventory, showing stock on hand against par level for each item
          </caption>
          <thead>
            <tr className="border-b border-line text-[0.75rem] uppercase tracking-[0.12em] text-muted">
              <th scope="col" className="px-5 py-3.5 font-medium">Item</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Status</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Against par</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">On hand</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">Adjust</th>
            </tr>
          </thead>
          <tbody>
            {rows === null && !loadError
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-line/60">
                    <td colSpan={5} className="px-5 py-4">
                      <div className="h-10 animate-pulse rounded-lg bg-ground-2" />
                    </td>
                  </tr>
                ))
              : null}
            {visible.map((row) => (
              <tr key={row.id} className="border-b border-line/60 last:border-0">
                <th scope="row" className="px-5 py-3.5 font-normal">
                  <span className="flex items-center gap-3">
                    <ProductThumb
                      photo={row.photo}
                      shape={row.shape}
                      palette={row.palette}
                      alt=""
                      className="h-10 w-10"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9375rem]">{row.name}</span>
                      <span className="block text-[0.75rem] text-muted">
                        par {row.par} {row.unit}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="px-5 py-3.5">
                  <StatusChip status={row.status} />
                </td>
                <td className="px-5 py-3.5">
                  <Meter
                    value={row.onHand}
                    limit={row.par || 1}
                    status={row.status}
                    label={row.par ? Math.round((row.onHand / row.par) * 100) + '% of par' : 'No par set'}
                    className="w-40"
                  />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <span className="text-[1.0625rem] tabular-nums">{row.onHand}</span>
                  <span className="ml-1 text-[0.75rem] text-muted">{row.unit}</span>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => run(row.id, () => api.adjustStock(row.id, -1))}
                      disabled={row.onHand === 0 || busy === row.id}
                      className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-30"
                      aria-label={'Remove one ' + row.name}
                    >
                      <Icon name="minus" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => run(row.id, () => api.adjustStock(row.id, 1))}
                      disabled={busy === row.id}
                      className="grid h-9 w-9 place-items-center rounded-full border border-line transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-30"
                      aria-label={'Add one ' + row.name}
                    >
                      <Icon name="plus" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => run(row.id, () => api.restock(row.id))}
                      disabled={row.onHand >= row.par || busy === row.id}
                      className="rounded-full border border-line px-3 py-2 text-[0.75rem] transition-colors hover:border-ink hover:bg-ink hover:text-paper disabled:opacity-30"
                    >
                      To par
                    </button>
                    <span
                      className={cn(
                        'w-24 text-[0.75rem]',
                        rowError?.id === row.id ? 'text-accent' : 'text-muted',
                      )}
                      aria-live="polite"
                    >
                      {rowError?.id === row.id
                        ? rowError.message
                        : busy === row.id
                          ? 'Saving'
                          : saved === row.id
                            ? 'Saved'
                            : ''}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rows && visible.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line py-16 text-center text-muted">
          Nothing to restock in this category.
        </p>
      ) : null}

      <Ingredients />
    </StaffShell>
  )
}
