import { useState } from 'react'
import { motion } from 'motion/react'
import { CHART_SURFACE, MARK } from './tokens'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { cn } from '../../lib/cn'

/**
 * Part-to-whole across a few named categories. Horizontal, because the
 * category names are words rather than dates.
 *
 * Segments are separated by a 2px gap in the surface colour rather than a
 * stroke, so no non-data ink is added. A legend is always present, and a
 * table view carries every value for anyone the colours fail.
 */
export function StackedBar({ segments, total, formatValue, ariaLabel }) {
  const [active, setActive] = useState(null)
  const [showTable, setShowTable] = useState(false)
  const reduced = useReducedMotion()

  return (
    <figure className="m-0">
      <div
        className="flex h-9 w-full overflow-hidden rounded-lg"
        role="img"
        aria-label={ariaLabel}
        style={{ gap: MARK.gap, background: CHART_SURFACE }}
      >
        {segments.map((s, i) => {
          const share = (s.value / total) * 100
          const on = active === i
          // Only label inside when the segment can hold the text comfortably.
          const roomForLabel = share > 13
          return (
            <motion.button
              key={s.id}
              type="button"
              className="relative h-full shrink-0 focus-visible:outline-none"
              style={{ background: s.color, opacity: active === null || on ? 1 : 0.5 }}
              initial={reduced ? false : { width: 0 }}
              animate={{ width: share + '%' }}
              transition={{ duration: 0.8, delay: reduced ? 0 : i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={s.label + ', ' + formatValue(s.value) + ', ' + share.toFixed(0) + '%'}
            >
              {roomForLabel ? (
                <span className="px-2 text-[0.6875rem] font-medium text-white tabular-nums">
                  {share.toFixed(0)}%
                </span>
              ) : null}
            </motion.button>
          )
        })}
      </div>

      {/* Legend: identity never rests on colour alone. */}
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((s, i) => (
          <li
            key={s.id}
            className={cn(
              'flex items-center gap-2 text-[0.8125rem] transition-opacity',
              active !== null && active !== i && 'opacity-45',
            )}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: s.color }}
              aria-hidden="true"
            />
            <span className="text-ink/75">{s.label}</span>
            <span className="tabular-nums text-muted">{formatValue(s.value)}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setShowTable((v) => !v)}
        className="mt-4 text-[0.75rem] text-muted underline underline-offset-4 transition-colors hover:text-ink"
        aria-expanded={showTable}
      >
        {showTable ? 'Hide table' : 'View as table'}
      </button>

      {showTable ? (
        <table className="mt-3 w-full text-left text-[0.8125rem]">
          <caption className="sr-only">{ariaLabel}</caption>
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="py-2 font-medium">Category</th>
              <th scope="col" className="py-2 text-right font-medium">Revenue</th>
              <th scope="col" className="py-2 text-right font-medium">Share</th>
            </tr>
          </thead>
          <tbody>
            {segments.map((s) => (
              <tr key={s.id} className="border-b border-line/60">
                <th scope="row" className="py-2 font-normal">{s.label}</th>
                <td className="py-2 text-right tabular-nums">{formatValue(s.value)}</td>
                <td className="py-2 text-right tabular-nums">
                  {((s.value / total) * 100).toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </figure>
  )
}
