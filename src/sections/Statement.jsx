import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { CountUp } from '../components/motion/CountUp'

const PILLARS = [
  {
    title: 'Fresh',
    body: 'Nothing is held overnight. What does not sell goes to the shelter down the road, and the ovens start again at five.',
  },
  {
    title: 'Local',
    body: 'Flour from a mill two provinces over, fruit from farms inside forty kilometres, eggs from a family we have bought from for nine years.',
  },
  {
    title: 'Handmade',
    body: 'Every loaf is shaped by hand. No dough sheeter, no divider, no shortcuts that you would taste later.',
  },
]

const NUMBERS = [
  { to: 6, suffix: '', label: 'Bakes each day' },
  { to: 12, suffix: ' yrs', label: 'Starter kept alive' },
  { to: 40, suffix: ' km', label: 'Sourcing radius' },
  { to: 0, suffix: '', label: 'Preservatives used' },
]

export function Statement() {
  return (
    <>
      <section className="band relative">
        <div className="shell">
          <SplitText
            text="We built our own *oven*."
            className="text-display max-w-[14ch]"
          />
          <Reveal delay={0.2} className="mt-12 grid gap-10 md:grid-cols-2">
            <p className="text-lead text-ink/75">
              A brick deck oven, laid by hand in the back of the shop, because the convection units
              we could afford were drying the crust before the crumb ever set.
            </p>
            <p className="text-lead text-ink/75">
              It holds heat the way stone does, which means steam where we want it and a base that
              caramelises instead of burning. Everything on this menu was built around that oven.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="relative bg-ground-2">
        <div className="shell band">
          <SplitText
            text="Unlocking flavour, every *morning*."
            className="text-h2 max-w-[18ch]"
          />

          <div className="mt-16 grid gap-x-10 gap-y-12 md:grid-cols-3">
            {PILLARS.map((pillar, i) => (
              <Reveal key={pillar.title} delay={i * 0.1}>
                <div className="border-t border-ink/15 pt-6">
                  <span className="eyebrow text-muted">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-4 text-h3">{pillar.title}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/65">{pillar.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <dl className="mt-20 grid grid-cols-2 gap-8 border-t border-ink/15 pt-10 lg:grid-cols-4">
              {NUMBERS.map((n) => (
                <div key={n.label}>
                  <dd className="text-h2">
                    <CountUp to={n.to} suffix={n.suffix} />
                  </dd>
                  <dt className="mt-2 text-[0.875rem] text-muted">{n.label}</dt>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>
    </>
  )
}
