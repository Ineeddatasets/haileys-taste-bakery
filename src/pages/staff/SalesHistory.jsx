import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { cn, formatPrice } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'

const CHANNELS = [
  { id: 'all', label: 'All sales' },
  { id: 'counter', label: 'Counter' },
  { id: 'online', label: 'Online orders' },
]

function when(iso) {
  return new Date(iso).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Recent receipts, for reprints, refunds questions and closing the till. */
export default function SalesHistory() {
  const [sales, setSales] = useState(null)
  const [error, setError] = useState(null)
  const [channel, setChannel] = useState('all')
  const [open, setOpen] = useState(null)

  const load = useCallback(() => {
    setError(null)
    api.sales(100).then(setSales, (e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const visible = useMemo(
    () => (sales ?? []).filter((s) => channel === 'all' || s.channel === channel),
    [sales, channel],
  )
  const total = visible.reduce((sum, s) => sum + s.total, 0)

  return (
    <StaffShell
      title="Sales history"
      subtitle={
        sales
          ? visible.length + ' receipts shown, ' + formatPrice(total) + ' in total.'
          : 'Loading recent receipts.'
      }
      actions={
        <Button variant="outline" onClick={load} aria-label="Refresh sales">
          Refresh
        </Button>
      }
    >
      <div className="flex gap-1 rounded-full border border-line p-1 sm:w-fit">
        {CHANNELS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChannel(c.id)}
            aria-pressed={channel === c.id}
            className={cn(
              'flex-1 whitespace-nowrap rounded-full px-4 py-2 text-[0.8125rem] transition-colors duration-300',
              channel === c.id ? 'bg-ink text-paper' : 'text-ink/60 hover:text-ink',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-6 overflow-x-auto rounded-card border border-line bg-paper">
        <table className="w-full min-w-[44rem] text-left">
          <caption className="sr-only">Recent sales, newest first</caption>
          <thead>
            <tr className="border-b border-line text-[0.75rem] uppercase tracking-[0.12em] text-muted">
              <th scope="col" className="px-5 py-3.5 font-medium">Receipt</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Time</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Taken by</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Paid</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {sales === null && !error
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-2">
                      <div className="h-9 animate-pulse rounded bg-ground-2" />
                    </td>
                  </tr>
                ))
              : null}
            {visible.map((sale) => {
              const expanded = open === sale.reference
              return (
                <Fragment key={sale.reference}>
                  <tr className={cn('border-b border-line/60', expanded && 'bg-ground/60')}>
                    <th scope="row" className="px-5 py-3 font-normal">
                      <button
                        type="button"
                        onClick={() => setOpen(expanded ? null : sale.reference)}
                        aria-expanded={expanded}
                        className="inline-flex items-center gap-2 text-[0.875rem] tabular-nums hover:text-accent"
                      >
                        <Icon
                          name="chevronDown"
                          className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')}
                        />
                        {sale.reference}
                      </button>
                    </th>
                    <td className="px-5 py-3 text-[0.875rem] text-muted">{when(sale.createdAt)}</td>
                    <td className="px-5 py-3 text-[0.875rem]">
                      {sale.channel === 'online' ? (
                        <span className="text-muted">Online order</span>
                      ) : (
                        sale.cashier ?? 'Counter'
                      )}
                    </td>
                    <td className="px-5 py-3 text-[0.875rem]">{sale.method}</td>
                    <td className="px-5 py-3 text-right text-[0.9375rem] tabular-nums">
                      {formatPrice(sale.total)}
                    </td>
                  </tr>
                  {expanded ? (
                    <tr className="border-b border-line/60 bg-ground/60">
                      <td colSpan={5} className="px-5 pb-5 pt-1">
                        <div className="grid gap-6 rounded-xl border border-line bg-paper p-5 sm:grid-cols-2">
                          <ul className="space-y-1.5 text-[0.875rem]">
                            {sale.items.map((line, i) => (
                              <li key={i} className="flex justify-between gap-4">
                                <span className="min-w-0 truncate">
                                  {line.qty} &times; {line.name}
                                </span>
                                <span className="shrink-0 tabular-nums">
                                  {formatPrice(line.unitPrice * line.qty)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <dl className="space-y-1.5 text-[0.875rem]">
                            <div className="flex justify-between">
                              <dt className="text-muted">Net of VAT</dt>
                              <dd className="tabular-nums">{formatPrice(sale.net)}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-muted">VAT 12%</dt>
                              <dd className="tabular-nums">{formatPrice(sale.vat)}</dd>
                            </div>
                            {sale.discount > 0 ? (
                              <div className="flex justify-between">
                                <dt className="text-muted">Discount</dt>
                                <dd className="tabular-nums text-accent">-{formatPrice(sale.discount)}</dd>
                              </div>
                            ) : null}
                            {sale.method === 'Cash' ? (
                              <div className="flex justify-between">
                                <dt className="text-muted">Tendered, change</dt>
                                <dd className="tabular-nums">
                                  {formatPrice(sale.tendered)}, {formatPrice(sale.change)}
                                </dd>
                              </div>
                            ) : null}
                          </dl>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {sales && visible.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line py-16 text-center text-muted">
          No sales to show yet.
        </p>
      ) : null}
    </StaffShell>
  )
}
