import { useState } from 'react'
import { api } from '../../api'
import { cn } from '../../lib/cn'
import { Icon } from './Icon'

// Matches the backend's opening hours (OPENING_TIME and CLOSING_TIME). The
// server checks again, so a mismatch only means a clear error message.
const OPENS = '06:00'
const CLOSES = '18:00'

const pad = (n) => String(n).padStart(2, '0')
const isoDay = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())

/** A sensible first suggestion: an hour from now on the half hour, or 9 AM tomorrow after hours. */
function suggestion() {
  const now = new Date()
  const minutes = Math.ceil((now.getHours() * 60 + now.getMinutes() + 60) / 30) * 30
  if (minutes <= 17 * 60 + 30) {
    return { date: isoDay(now), time: pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60) }
  }
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  return { date: isoDay(tomorrow), time: '09:00' }
}

/**
 * Shows when an order will be ready or delivered, and lets store staff or a
 * manager set or change it. Customers do not pick a time at checkout; the
 * shop sets it here once it has seen the order, and the customer is told by
 * email and text.
 *
 * `order` needs id, fulfilment, slot, slotDate and slotTime. `onSaved` gets
 * the order the server sends back.
 */
export function ScheduleControl({ order, onSaved, className }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const what = order.fulfilment === 'delivery' ? 'delivery' : 'pickup'

  const open = () => {
    setDraft(
      order.slotDate && order.slotTime
        ? { date: order.slotDate, time: order.slotTime }
        : suggestion(),
    )
    setError(null)
    setEditing(true)
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const updated = await api.scheduleOrder(order.id, draft)
      setEditing(false)
      onSaved?.(updated)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    return (
      <div className={cn('flex flex-wrap items-center gap-2', className)}>
        {order.slot ? (
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] tabular-nums">
            <Icon name="clock" className="h-3.5 w-3.5 text-muted" />
            {order.slot}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-accent">
            <Icon name="clock" className="h-3.5 w-3.5" />
            No {what} time yet
          </span>
        )}
        <button
          type="button"
          onClick={open}
          className={cn(
            'rounded-full px-3 py-1.5 text-[0.75rem] font-medium transition-colors',
            order.slot
              ? 'border border-line text-ink/70 hover:border-ink hover:text-ink'
              : 'bg-accent text-paper hover:bg-ink',
          )}
          aria-label={(order.slot ? 'Change the ' : 'Set the ') + what + ' time for ' + order.id}
        >
          {order.slot ? 'Change' : 'Set time'}
        </button>
      </div>
    )
  }

  const today = isoDay(new Date())
  const last = new Date()
  last.setDate(last.getDate() + 30)

  return (
    <form onSubmit={save} className={cn('rounded-xl border border-line bg-ground p-3', className)}>
      <p className="text-[0.75rem] font-medium">
        {order.fulfilment === 'delivery' ? 'Deliver on' : 'Ready for pickup on'}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Date for {order.id}</span>
          <input
            type="date"
            required
            value={draft.date}
            min={today}
            max={isoDay(last)}
            onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
            className="h-9 w-full min-w-[8.5rem] rounded-lg border border-line bg-paper px-2.5 text-[0.8125rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </label>
        <label>
          <span className="sr-only">Time for {order.id}</span>
          <input
            type="time"
            required
            value={draft.time}
            min={OPENS}
            max={CLOSES}
            step={900}
            onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))}
            className="h-9 w-[7.5rem] rounded-lg border border-line bg-paper px-2.5 text-[0.8125rem] tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </label>
      </div>
      {error ? (
        <p className="mt-2 text-[0.75rem] text-accent" role="alert">{error}</p>
      ) : (
        <p className="mt-2 text-[0.75rem] text-muted">
          Open 6:00 AM to 6:00 PM. The customer gets an email and a text.
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-ink px-3.5 py-1.5 text-[0.75rem] font-medium text-paper transition-colors hover:bg-accent disabled:opacity-50"
        >
          {saving ? 'Saving' : 'Save time'}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={saving}
          className="rounded-full border border-line px-3.5 py-1.5 text-[0.75rem] transition-colors hover:border-ink"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
