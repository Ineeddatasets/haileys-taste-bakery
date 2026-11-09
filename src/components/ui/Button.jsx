import { Link } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { useMagnetic } from '../../lib/useMagnetic'
import { Icon } from './Icon'

const VARIANTS = {
  solid:
    'bg-ink text-paper hover:bg-accent',
  accent:
    'bg-accent text-paper hover:bg-accent-deep',
  outline:
    'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-paper',
  ghostLight:
    'border border-paper/35 text-paper backdrop-blur-sm hover:bg-paper hover:text-ink',
  quiet:
    'text-ink hover:text-accent',
}

const SIZES = {
  sm: 'h-9 px-4 text-[0.8125rem]',
  md: 'h-12 px-6 text-[0.9375rem]',
  lg: 'h-14 px-8 text-base',
}

/**
 * Pill button in the reference site's idiom. Primary calls to action get
 * a light magnetic pull toward the cursor on pointer-fine devices.
 */
export function Button({
  as = 'button',
  to,
  href,
  variant = 'solid',
  size = 'md',
  className,
  children,
  icon,
  magnetic = false,
  ...rest
}) {
  const ref = useMagnetic(magnetic ? 0.22 : 0, magnetic ? 70 : 0)

  const classes = cn(
    'group inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em]',
    'transition-[background-color,color,border-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
    'disabled:pointer-events-none disabled:opacity-40 will-change-transform',
    VARIANTS[variant],
    SIZES[size],
    className,
  )

  const inner = (
    <>
      {children}
      {icon ? (
        <Icon
          name={icon}
          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
        />
      ) : null}
    </>
  )

  if (to) {
    return (
      <Link ref={magnetic ? ref : undefined} to={to} className={classes} {...rest}>
        {inner}
      </Link>
    )
  }
  if (href) {
    return (
      <a ref={magnetic ? ref : undefined} href={href} className={classes} {...rest}>
        {inner}
      </a>
    )
  }
  const Tag = as
  return (
    <Tag ref={magnetic ? ref : undefined} className={classes} {...rest}>
      {inner}
    </Tag>
  )
}
