import { motion } from 'motion/react'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { cn } from '../../lib/cn'

/**
 * Clip-reveals a headline one word at a time. Each word sits in an
 * overflow-hidden box and slides up from beneath its own baseline.
 *
 * Each word carries its own initial/animate pair with a computed delay
 * rather than inheriting a parent variant. Propagating variants across
 * the plain clip wrapper turned out to be unreliable, and a headline
 * that occasionally never appears is not a trade worth making.
 *
 * `text` may wrap a word in *asterisks* to set it in the serif italic —
 * the single accent that warms the grotesque up.
 */
export function SplitText({
  text,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.055,
  duration = 0.9,
  as: Tag = 'h2',
  inView = true,
}) {
  const reduced = useReducedMotion()
  const words = text.split(' ')

  if (reduced) {
    return (
      <Tag className={className}>
        {words.map((word, index) => (
          <span
            key={word + index}
            className={cn(word.includes('*') && 'em-serif', wordClassName)}
          >
            {word.replaceAll('*', '')}
            {index < words.length - 1 ? ' ' : null}
          </span>
        ))}
      </Tag>
    )
  }

  return (
    <Tag className={className}>
      {words.map((word, index) => {
        const emphasised = word.includes('*')
        const clean = word.replaceAll('*', '')
        const motionProps = inView
          ? {
              initial: { y: '110%' },
              whileInView: { y: '0%' },
              viewport: { once: true, margin: '0px 0px -12% 0px' },
            }
          : { initial: { y: '110%' }, animate: { y: '0%' } }

        return (
          <span
            key={clean + index}
            className="inline-block overflow-hidden pb-[0.12em] align-bottom"
          >
            <motion.span
              className={cn('inline-block', emphasised && 'em-serif', wordClassName)}
              {...motionProps}
              transition={{
                duration,
                delay: delay + index * stagger,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {clean}
            </motion.span>
            {index < words.length - 1 ? ' ' : null}
          </span>
        )
      })}
    </Tag>
  )
}
