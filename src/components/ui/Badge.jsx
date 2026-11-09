import { cn } from '../../lib/cn'

export function Badge({ children, tone = 'neutral', className }) {
  const tones = {
    neutral: 'border-ink/15 text-ink/65',
    accent: 'border-accent/35 text-accent',
    honey: 'border-honey/50 text-[#8a5f14]',
    light: 'border-paper/30 text-paper/85',
  }
  return (
    <span
      className={cn(
        'eyebrow inline-flex items-center rounded-full border px-3 py-1.5',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
