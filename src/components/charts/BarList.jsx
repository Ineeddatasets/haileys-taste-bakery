import { motion } from 'motion/react'
import { SEQUENTIAL, STATUS, MARK } from './tokens'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { cn } from '../../lib/cn'
import { Icon } from '../ui/Icon'

/**
 * Ranked magnitude across nominal categories. Every bar takes the same slot-1
 * hue: bar length already encodes the value, so spending the identity channel
 * on a value ramp would double-encode it.
 */
export function BarList({ rows, formatValue, max, ariaLabel }) {
  const reduced = useReducedMotion()
  const ceiling = max ?? Math.max(...rows.map((r) => r.value))

  return (
    <ol className="space-y-3.5" aria-label={ariaLabel}>
      {rows.map((row, i) => (
        <li key={row.id}>
          <div className="flex items-baseline justify-between gap-4 text-[0.8125rem]">
            <span className="truncate text-ink/80">{row.label}</span>
            <span className="shrink-0 tabular-nums text-ink">{formatValue(row.value)}</span>
          </div>
          <div className="mt-1.5 h-2 w-full rounded-full bg-ground-2">
            <motion.div
              className="h-full rounded-full"
              style={{ background: SEQUENTIAL }}
              initial={reduced ? false : { width: 0 }}
              animate={{ width: (row.value / ceiling) * 100 + '%' }}
              transition={{
                duration: 0.7,
                delay: reduced ? 0 : i * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

const STATUS_ICON = { good: 'check', warning: 'clock', critical: 'spark' }

/**
 * A single ratio against a limit. Status colour is reserved for state and
 * always ships with an icon and a word, never colour alone.
 */
export function Meter({ value, limit, status, label, className }) {
  const reduced = useReducedMotion()
  const pct = Math.min(100, (value / limit) * 100)
  const color = STATUS[status === 'low' ? 'warning' : status] ?? STATUS.good

  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-center gap-1.5">
        <Icon
          name={STATUS_ICON[status === 'low' ? 'warning' : status] ?? 'check'}
          className="h-3.5 w-3.5 shrink-0"
          strokeWidth={2}
        />
        <span className="text-[0.75rem] whitespace-nowrap">{label}</span>
      </div>
      <div
        className="mt-1.5 h-1.5 w-full rounded-full bg-ground-2"
        style={{ height: MARK.gap * 3 }}
      >
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={reduced ? false : { width: 0 }}
          animate={{ width: pct + '%' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}

/** Headline number with its change against the previous period. */
export function StatTile({ label, value, delta, hint, hero = false }) {
  const up = delta > 0
  const flat = delta === 0 || delta === undefined

  return (
    <div className="min-w-0 overflow-hidden">
      <p className="eyebrow text-muted">{label}</p>
      {/* Sized to sit in a quarter-width dashboard cell without colliding
          with its neighbour. The display scale belongs on the marketing
          page, not in a KPI row. */}
      <p
        className={cn(
          'mt-3 truncate tabular-nums leading-none tracking-[-0.03em]',
          hero ? 'text-[clamp(1.75rem,2.3vw,2.25rem)]' : 'text-[clamp(1.375rem,1.8vw,1.625rem)]',
        )}
      >
        {value}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]">
        {!flat ? (
          <span
            className="flex items-center gap-1 tabular-nums"
            style={{ color: up ? STATUS.good : STATUS.critical }}
          >
            <Icon
              name="arrow"
              className={cn('h-3.5 w-3.5', up ? '-rotate-45' : 'rotate-45')}
              strokeWidth={2}
            />
            {Math.abs(delta).toFixed(1)}%
          </span>
        ) : null}
        {hint ? <span className="text-muted">{hint}</span> : null}
      </div>
    </div>
  )
}
