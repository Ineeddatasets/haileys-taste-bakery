import { motion } from 'motion/react'
import { SplitText } from '../../components/motion/SplitText'
import { PhotoWall } from '../../components/art/PhotoWall'
import { Button } from '../../components/ui/Button'
import { useReducedMotion } from '../../lib/useReducedMotion'

const EASE = [0.22, 1, 0.36, 1]

export function LandingHero() {
  const reduced = useReducedMotion()
  const rise = (delay) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.8, delay, ease: EASE },
        }

  return (
    <section>
      <div className="shell grid items-center gap-12 pb-20 pt-12 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-16 lg:pt-16">
        <div>
          {/* Two lines, each its own reveal, so the break always falls
              after the first sentence instead of wherever the width lands. */}
          <h1 className="text-[clamp(2.75rem,5.2vw,4.75rem)] leading-[1.1] tracking-[-0.04em] text-paper">
            <SplitText as="span" text="Baked at six." inView={false} delay={0.1} className="block" />
            <SplitText
              as="span"
              text="*Yours* still warm."
              inView={false}
              delay={0.3}
              className="block pb-1"
            />
          </h1>
          <motion.p {...rise(0.5)} className="mt-7 max-w-md text-lead text-paper/70">
            Order the morning bake online. We tell you when it is ready, and you collect it still
            warm from the counter.
          </motion.p>
          <motion.div {...rise(0.65)} className="mt-9 flex flex-wrap gap-3">
            <Button to="/menu" variant="accent" size="lg" icon="arrow" magnetic>
              Order ahead
            </Button>
            <Button to="/login" variant="ghostLight" size="lg">
              Sign in
            </Button>
          </motion.div>
        </div>

        <motion.div
          {...(reduced
            ? {}
            : {
                initial: { opacity: 0, scale: 0.97 },
                animate: { opacity: 1, scale: 1 },
                transition: { duration: 1, delay: 0.2, ease: EASE },
              })}
        >
          <PhotoWall className="h-[420px] rounded-card sm:h-[520px] lg:h-[min(74dvh,700px)]" />
        </motion.div>
      </div>
    </section>
  )
}
