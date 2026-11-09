import { useState } from 'react'
import { motion } from 'motion/react'
import { SEQUENTIAL, GRID, AXIS_TEXT, MARK } from './tokens'
import { useReducedMotion } from '../../lib/useReducedMotion'

/** Rounds an axis maximum up to a clean number. */
function niceMax(value) {
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  return Math.ceil(value / (magnitude / 2)) * (magnitude / 2)
}

/**
 * A single series over time. One hue, because bar height already carries the
 * magnitude, so there is no legend box to draw: the title names the series.
 */
export function ColumnChart({
  data,
  height = 220,
  formatValue = (v) => String(v),
  formatLabel = (d) => d.label,
  ariaLabel,
}) {
  const [active, setActive] = useState(null)
  const reduced = useReducedMotion()

  const max = niceMax(Math.max(...data.map((d) => d.value)))
  const ticks = [0, max / 2, max]
  const slot = 100 / data.length
  const barWidth = Math.min(MARK.barMax / 6, slot * 0.5)
  const peak = data.reduce((a, b) => (b.value > a.value ? b : a), data[0])

  return (
    <figure className="m-0">
      <div className="relative" style={{ height }}>
        {/* gridlines and axis values */}
        <div className="absolute inset-0 flex flex-col-reverse justify-between">
          {ticks.map((t) => (
            <div key={t} className="relative flex items-center">
              <span
                className="absolute -top-2 left-0 text-[0.6875rem] tabular-nums"
                style={{ color: AXIS_TEXT }}
              >
                {formatValue(t)}
              </span>
              <span className="ml-14 h-px w-[calc(100%-3.5rem)]" style={{ background: GRID }} />
            </div>
          ))}
        </div>

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-y-0 right-0 h-full"
          style={{ width: 'calc(100% - 3.5rem)' }}
          role="img"
          aria-label={ariaLabel}
        >
          {data.map((d, i) => {
            const h = (d.value / max) * 100
            const x = i * slot + slot / 2 - barWidth / 2
            const on = active === i
            return (
              <motion.rect
                key={d.label}
                x={x}
                width={barWidth}
                rx={MARK.radius / 4}
                fill={SEQUENTIAL}
                opacity={active === null || on ? 1 : 0.45}
                initial={reduced ? false : { y: 100, height: 0 }}
                animate={{ y: 100 - h, height: h }}
                transition={{
                  duration: 0.7,
                  delay: reduced ? 0 : i * 0.03,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            )
          })}
        </svg>

        {/* hit targets, sized generously rather than to the mark */}
        <div className="absolute inset-y-0 right-0 flex" style={{ width: 'calc(100% - 3.5rem)' }}>
          {data.map((d, i) => (
            <button
              key={d.label}
              type="button"
              className="h-full flex-1 focus-visible:outline-none"
              style={{ background: 'transparent' }}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={formatLabel(d) + ', ' + formatValue(d.value)}
            />
          ))}
        </div>

        {active !== null ? (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-3 py-2 text-paper shadow-lg"
            style={{ left: 'calc(3.5rem + (100% - 3.5rem) * ' + (active + 0.5) / data.length + ')' }}
          >
            <p className="text-[0.6875rem] whitespace-nowrap opacity-65">
              {formatLabel(data[active])}
            </p>
            <p className="text-[0.9375rem] tabular-nums whitespace-nowrap">
              {formatValue(data[active].value)}
            </p>
          </div>
        ) : null}
      </div>

      <figcaption className="mt-3 flex justify-between text-[0.6875rem]" style={{ color: AXIS_TEXT }}>
        <span>{formatLabel(data[0])}</span>
        {/* label the extreme only; the axis and tooltip carry the rest */}
        <span className="text-ink">
          Peak {formatLabel(peak)} at {formatValue(peak.value)}
        </span>
        <span>{formatLabel(data[data.length - 1])}</span>
      </figcaption>
    </figure>
  )
}
