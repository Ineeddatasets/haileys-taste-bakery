import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { SplitText } from '../components/motion/SplitText'
import { Reveal, RevealGroup, RevealItem } from '../components/motion/Reveal'
import { PastryArt } from '../components/art/PastryArt'
import { GrainOverlay } from '../components/art/GrainOverlay'
import { Icon } from '../components/ui/Icon'
import { useReducedMotion } from '../lib/useReducedMotion'

const CARDS = [
  {
    kicker: 'Enter the',
    title: 'Bread Room',
    body: 'Long ferments, wild yeast, and a starter older than the shop itself.',
    shape: 'boule',
    palette: 'rye',
    glow: 'rgba(138,90,52,0.55)',
    to: '/menu?category=bread',
  },
  {
    kicker: 'Step into the',
    title: 'Pastry Lab',
    body: 'Lamination in a tropical kitchen, fought one cold fold at a time.',
    shape: 'croissant',
    palette: 'butter',
    glow: 'rgba(232,163,61,0.55)',
    to: '/menu?category=pastry',
  },
  {
    kicker: 'Visit the',
    title: 'Cake Studio',
    body: 'Celebration work, built to order and finished the morning it leaves.',
    shape: 'cake',
    palette: 'berry',
    glow: 'rgba(200,69,47,0.5)',
    to: '/menu?category=cake',
  },
]

export function CraftGrid() {
  const reduced = useReducedMotion()

  return (
    <section id="craft" className="band scroll-mt-24">
      <div className="shell">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SplitText text="The craft behind *Hailey's*." className="text-h2 max-w-[16ch]" />
          <Reveal delay={0.2}>
            <Link
              to="/menu"
              className="group inline-flex items-center gap-2 text-[0.9375rem] font-medium transition-colors hover:text-accent"
            >
              Explore the menu
              <Icon
                name="arrowUpRight"
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </Reveal>
        </div>

        <RevealGroup className="mt-14 grid gap-5 lg:grid-cols-3" stagger={0.09}>
          {CARDS.map((card) => (
            <RevealItem key={card.title}>
              <Link
                to={card.to}
                className="group relative block h-full overflow-hidden rounded-card bg-ink text-paper"
              >
                <GrainOverlay opacity={0.12} className="mix-blend-overlay" />
                <div
                  className="pointer-events-none absolute -bottom-1/4 left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full opacity-55 blur-[90px] transition-opacity duration-700 group-hover:opacity-100"
                  style={{
                    background: 'radial-gradient(circle, ' + card.glow + ', transparent 70%)',
                  }}
                  aria-hidden="true"
                />

                <div className="relative flex h-full min-h-[26rem] flex-col justify-between p-8">
                  <div>
                    <p className="eyebrow text-paper/45">{card.kicker}</p>
                    <h3 className="mt-3 text-h3">{card.title}</h3>
                  </div>

                  <motion.div
                    className="pointer-events-none mx-auto w-[62%] py-6"
                    whileHover={reduced ? undefined : { scale: 1.08, rotate: 4 }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <PastryArt
                      shape={card.shape}
                      palette={card.palette}
                      className="h-full w-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
                    />
                  </motion.div>

                  <div className="flex items-end justify-between gap-4">
                    <p className="max-w-[26ch] text-[0.9375rem] leading-relaxed text-paper/60">
                      {card.body}
                    </p>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-paper/25 transition-colors duration-300 group-hover:border-accent group-hover:bg-accent">
                      <Icon name="arrow" className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
