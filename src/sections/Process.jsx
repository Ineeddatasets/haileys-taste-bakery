import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { PastryArt } from '../components/art/PastryArt'
import { useReducedMotion } from '../lib/useReducedMotion'

const STEPS = [
  {
    time: '4:40 PM',
    day: 'Day one',
    title: 'Feed the starter',
    body: 'The levain gets its last feeding of the day and is left to triple on the bench while the shop closes around it.',
    shape: 'boule',
    palette: 'rye',
  },
  {
    time: '9:00 PM',
    day: 'Day one',
    title: 'Mix and fold',
    body: 'Flour and water rest together first, then salt and levain go in. Four folds an hour apart, then the dough goes cold.',
    shape: 'loaf',
    palette: 'cream',
  },
  {
    time: '5:00 AM',
    day: 'Day two',
    title: 'Shape and score',
    body: 'Every piece is divided and shaped by hand, given a short bench rest, and scored the moment before it goes in.',
    shape: 'baguette',
    palette: 'butter',
  },
  {
    time: '6:00 AM',
    day: 'Day two',
    title: 'Onto the stone',
    body: 'Steam for the first ten minutes, then the vents open and the crust sets dark. It cools on the rack, never in a bag.',
    shape: 'croissant',
    palette: 'butter',
  },
]

export function Process() {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 60%', 'end 80%'],
  })
  const lineHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  return (
    <section ref={ref} className="band relative">
      <div className="shell">
        <div className="max-w-3xl">
          <p className="eyebrow mb-5 text-muted">From flour to counter</p>
          <SplitText text="Made the *slow* way." className="text-h2" />
          <Reveal delay={0.2}>
            <p className="mt-8 text-lead text-ink/70">
              Two days pass between the first feeding and the moment a loaf reaches you. Most of
              that time nothing is happening at all, which is exactly the point.
            </p>
          </Reveal>
        </div>

        <div className="relative mt-20">
          {/* the spine, drawn in as you scroll */}
          <div
            className="absolute left-[7px] top-2 hidden h-full w-px bg-line md:block"
            aria-hidden="true"
          >
            <motion.div
              className="w-full bg-accent"
              style={reduced ? { height: '100%' } : { height: lineHeight }}
            />
          </div>

          <ol className="space-y-16 md:space-y-20">
            {STEPS.map((step, i) => (
              <li key={step.title} className="relative md:pl-16">
                <span
                  className="absolute left-0 top-2 hidden h-4 w-4 rounded-full border-2 border-ground bg-ink md:block"
                  aria-hidden="true"
                />
                <Reveal delay={0.05}>
                  <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-[0.9375rem] font-medium tabular-nums text-accent">
                          {step.time}
                        </span>
                        <span className="eyebrow text-muted">{step.day}</span>
                      </div>
                      <h3 className="mt-3 text-h3">{step.title}</h3>
                      <p className="mt-3 max-w-lg text-[0.9375rem] leading-relaxed text-ink/65">
                        {step.body}
                      </p>
                    </div>
                    <div className="grid h-32 w-32 shrink-0 place-items-center rounded-card bg-ground-2 md:h-36 md:w-36">
                      <PastryArt
                        shape={step.shape}
                        palette={step.palette}
                        className="h-24 w-24 md:h-28 md:w-28"
                      />
                    </div>
                  </div>
                </Reveal>
                <span className="sr-only">Step {i + 1}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
