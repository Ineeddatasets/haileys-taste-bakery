import { motion } from 'motion/react'
import { HeroScene } from '../components/art/HeroScene'
import { SplitText } from '../components/motion/SplitText'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { scrollToId } from '../lib/useLenis'
import { useReducedMotion } from '../lib/useReducedMotion'

const FACTS = [
  { value: '5:00 AM', label: 'First mix' },
  { value: '36 hrs', label: 'Cold ferment' },
  { value: '12 yrs', label: 'Starter age' },
]

export function Hero() {
  const reduced = useReducedMotion()

  return (
    <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden">
      <HeroScene />

      <div className="shell relative pb-14 pt-40 sm:pb-20">
        <motion.p
          initial={reduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="eyebrow mb-7 flex items-center gap-2.5 text-paper/70"
        >
          <Icon name="wheat" className="h-4 w-4" strokeWidth={1.4} />
          Milled, mixed and baked on site
        </motion.p>

        <SplitText
          text="Baked to order. Born at *dawn*."
          as="h1"
          inView={false}
          delay={0.3}
          className="text-display max-w-[13ch] text-paper"
        />

        <div className="mt-10 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <motion.p
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="max-w-md text-lead text-paper/75"
          >
            A small bakery working on a long clock. We ferment overnight, laminate cold, and pull
            everything from the oven the same morning you eat it.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.85 }}
            className="flex flex-wrap items-center gap-3"
          >
            <Button to="/menu" variant="accent" size="lg" icon="arrow" magnetic>
              Order for pickup
            </Button>
            <Button
              variant="ghostLight"
              size="lg"
              onClick={() => scrollToId('craft')}
            >
              See the craft
            </Button>
          </motion.div>
        </div>

        <motion.dl
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 1 }}
          className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-paper/20 pt-7"
        >
          {FACTS.map((fact) => (
            <div key={fact.label}>
              <dt className="eyebrow text-paper/45">{fact.label}</dt>
              <dd className="mt-2 text-h3 text-paper">{fact.value}</dd>
            </div>
          ))}
        </motion.dl>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.3 }}
        className="pointer-events-none absolute bottom-6 right-6 hidden items-center gap-2 text-[0.75rem] uppercase tracking-[0.18em] text-paper/45 lg:flex"
      >
        Scroll
        <motion.span
          animate={reduced ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Icon name="chevronDown" className="h-4 w-4" />
        </motion.span>
      </motion.div>
    </section>
  )
}
