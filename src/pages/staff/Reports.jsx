import { useEffect, useState } from 'react'
import { api } from '../../api'
import { cn, formatPrice } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Reveal } from '../../components/motion/Reveal'

const REPORTS = [
  { id: 'sales', label: 'Sales', hint: 'Revenue by day, with category split' },
  { id: 'products', label: 'Products', hint: 'Units and revenue per item' },
  { id: 'inventory', label: 'Inventory', hint: 'Stock on hand against par' },
  { id: 'customers', label: 'Customers', hint: 'Who ordered, how often, and their spend' },
]

const RANGES = [
  { id: 7, label: 'Last 7 days' },
  { id: 14, label: 'Last 14 days' },
  { id: 30, label: 'Last 30 days' },
]

const FORMATS = [
  { id: 'csv', label: 'CSV', variant: 'outline' },
  { id: 'xlsx', label: 'Excel', variant: 'outline' },
  { id: 'pdf', label: 'PDF', variant: 'solid' },
]

function display(value, money, isDate) {
  if (money && typeof value === 'number') return formatPrice(value)
  if (isDate) {
    return new Date(value + 'T00:00:00').toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
    })
  }
  return typeof value === 'number' ? value.toLocaleString() : value
}

const MESSAGE_STATUS = {
  sent: { label: 'Sent', tone: 'text-ink' },
  logged: { label: 'Logged only', tone: 'text-muted' },
  failed: { label: 'Failed', tone: 'text-accent' },
}

/** Emails and texts the system sent: confirmations, pickup texts, stock alerts. */
function Messages() {
  const [items, setItems] = useState(null)
  const [error, setError] = useState(null)

  const load = () => {
    setError(null)
    api.notifications(30).then(setItems, (e) => setError(e.message))
  }
  useEffect(load, [])

  return (
    <section className="mt-14" aria-labelledby="messages-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="messages-heading" className="text-[1.375rem] tracking-[-0.02em]">
            Customer messages
          </h2>
          <p className="mt-1 text-[0.875rem] text-muted">
            Order emails, pickup texts and stock alerts, newest first. Without an email or SMS
            provider set on the server they are logged here instead of sent.
          </p>
        </div>
        <Button variant="outline" onClick={load} aria-label="Refresh messages">
          Refresh
        </Button>
      </div>

      {error ? (
        <p className="mt-5 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}
        </p>
      ) : null}

      <ul className="mt-5 divide-y divide-line/70 rounded-card border border-line bg-paper">
        {items === null && !error
          ? Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="p-4">
                <div className="h-10 animate-pulse rounded bg-ground-2" />
              </li>
            ))
          : null}
        {(items ?? []).map((m) => {
          const status = MESSAGE_STATUS[m.status] ?? { label: m.status, tone: 'text-muted' }
          return (
            <li key={m.id} className="flex gap-4 p-4">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ground-2"
                aria-hidden="true"
              >
                <Icon name={m.channel === 'sms' ? 'spark' : 'user'} className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-[0.875rem]">
                  <span className="min-w-0 truncate font-medium">
                    {m.subject || (m.channel === 'sms' ? 'Text message' : 'Email')}
                  </span>
                  <span className="shrink-0 text-[0.75rem] text-muted">
                    {new Date(m.createdAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-[0.8125rem] text-muted">
                  {m.channel === 'sms' ? 'SMS' : 'Email'} to {m.recipient} &middot;{' '}
                  <span className={status.tone}>{status.label}</span>
                </p>
              </div>
            </li>
          )
        })}
        {items && items.length === 0 ? (
          <li className="p-8 text-center text-[0.875rem] text-muted">No messages yet.</li>
        ) : null}
      </ul>
    </section>
  )
}

export default function Reports() {
  const [report, setReport] = useState('sales')
  const [range, setRange] = useState(14)
  const [table, setTable] = useState(null)
  const [error, setError] = useState(null)
  const [note, setNote] = useState(null)
  const [exporting, setExporting] = useState(null)

  useEffect(() => {
    let live = true
    setTable(null)
    setError(null)
    api.report(report, range).then(
      (next) => live && setTable(next),
      (e) => live && setError(e.message),
    )
    return () => {
      live = false
    }
  }, [report, range])

  const flash = (message, tone = 'ok') => {
    setNote({ message, tone })
    window.setTimeout(() => setNote(null), 4000)
  }

  const exportAs = async (format) => {
    setExporting(format)
    try {
      const filename = await api.exportReport(report, format, range)
      flash('Downloaded ' + filename + '.')
    } catch (e) {
      flash(e.message, 'error')
    } finally {
      setExporting(null)
    }
  }

  const active = REPORTS.find((r) => r.id === report)
  const ranged = report !== 'inventory'

  return (
    <StaffShell
      title="Reports"
      subtitle="Pull the numbers behind a decision, then take them out of the building."
      actions={FORMATS.map((f) => (
        <Button
          key={f.id}
          variant={f.variant}
          onClick={() => exportAs(f.id)}
          disabled={exporting !== null}
          icon={f.id === 'csv' ? 'arrow' : undefined}
        >
          {exporting === f.id ? 'Preparing' : f.label}
        </Button>
      ))}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <ul className="flex flex-wrap gap-2">
          {REPORTS.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setReport(r.id)}
                aria-pressed={report === r.id}
                className={cn(
                  'rounded-full border px-4 py-2.5 text-[0.875rem] transition-all duration-300',
                  report === r.id
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line hover:border-ink/40',
                )}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>

        {ranged ? (
          <div className="flex gap-1 rounded-full border border-line p-1">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                aria-pressed={range === r.id}
                className={cn(
                  'rounded-full px-4 py-2 text-[0.8125rem] transition-colors duration-300',
                  range === r.id ? 'bg-ink text-paper' : 'text-ink/60 hover:text-ink',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {note ? (
        <Reveal>
          <p
            className={cn(
              'mt-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-[0.875rem]',
              note.tone === 'error'
                ? 'border-accent/40 bg-accent/5 text-accent'
                : 'border-line bg-paper text-ink',
            )}
            role="status"
          >
            <Icon name={note.tone === 'error' ? 'close' : 'check'} className="h-4 w-4" strokeWidth={2.4} />
            {note.message}
          </p>
        </Reveal>
      ) : null}

      {error ? (
        <p className="mt-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-6 overflow-x-auto rounded-card border border-line bg-paper">
        <table className="w-full min-w-[42rem] text-left">
          <caption className="border-b border-line px-5 py-4 text-left">
            <span className="block text-[1.0625rem] font-medium">{active.label} report</span>
            <span className="mt-1 block text-[0.8125rem] text-muted">
              {active.hint}
              {table ? (
                <>
                  {' '}&middot; {table.rows.length} rows
                  {table.total !== null ? <> &middot; {formatPrice(table.total)}</> : null}
                </>
              ) : null}
            </span>
          </caption>
          {table ? (
            <>
              <thead>
                <tr className="border-b border-line text-[0.75rem] uppercase tracking-[0.12em] text-muted">
                  {table.head.map((h, i) => (
                    <th
                      key={h}
                      scope="col"
                      className={cn('px-5 py-3.5 font-medium', table.numeric[i] && 'text-right')}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i} className="border-b border-line/60 last:border-0">
                    {row.map((cell, k) => (
                      <td
                        key={k}
                        className={cn(
                          'px-5 py-3 text-[0.875rem]',
                          table.numeric[k] && 'text-right tabular-nums',
                        )}
                      >
                        {display(
                          cell,
                          table.money[k],
                          (report === 'sales' && k === 0) || (report === 'customers' && k === 4),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </>
          ) : (
            <tbody>
              {!error
                ? Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-2">
                        <div className="h-8 animate-pulse rounded bg-ground-2" />
                      </td>
                    </tr>
                  ))
                : null}
            </tbody>
          )}
        </table>
      </div>

      <p className="mt-5 text-[0.8125rem] text-muted">
        Amounts include 12% VAT. Excel and PDF files are generated by the server and every export
        is logged.
      </p>

      <Messages />
    </StaffShell>
  )
}
