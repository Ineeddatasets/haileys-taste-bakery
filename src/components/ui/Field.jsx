import { useId } from 'react'
import { cn } from '../../lib/cn'

export function Field({
  label,
  error,
  hint,
  className,
  as = 'input',
  children,
  ...rest
}) {
  const id = useId()
  const Tag = as
  const describedBy = error ? id + '-err' : hint ? id + '-hint' : undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="eyebrow text-ink/55">
        {label}
      </label>
      <Tag
        id={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full rounded-xl border bg-paper px-4 py-3.5 text-[0.9375rem] text-ink',
          'placeholder:text-muted/70 transition-colors duration-200',
          'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20',
          as === 'textarea' && 'min-h-28 resize-y',
          error ? 'border-accent' : 'border-line',
        )}
        {...rest}
      >
        {children}
      </Tag>
      {error ? (
        <p id={id + '-err'} className="text-[0.8125rem] text-accent">
          {error}
        </p>
      ) : hint ? (
        <p id={id + '-hint'} className="text-[0.8125rem] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
