import { Icon } from './Icon'

export function Stepper({ value, onChange, min = 1, max = 99, label = 'Quantity' }) {
  const set = (next) => onChange(Math.min(max, Math.max(min, next)))
  return (
    <div
      className="inline-flex items-center rounded-full border border-ink/20 bg-paper"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={value <= min}
        className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:text-accent disabled:opacity-30"
        aria-label={'Decrease ' + label.toLowerCase()}
      >
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <span className="w-8 text-center text-[0.9375rem] font-medium tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={value >= max}
        className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:text-accent disabled:opacity-30"
        aria-label={'Increase ' + label.toLowerCase()}
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  )
}
