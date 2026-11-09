import { Reveal } from '../../components/motion/Reveal'
import { useMinutesNow, shopStatus } from '../../lib/bakeClock'

const DETAILS = [
  { label: 'Shop hours', value: '6:00 AM to 6:00 PM, daily' },
  { label: 'Pickup', value: '7:00 AM to 5:00 PM' },
  { label: 'Delivery', value: 'Within the city' },
]

export function Visit() {
  const status = shopStatus(useMinutesNow())

  return (
    <section id="visit" className="scroll-mt-20 border-t border-paper/10">
      <div className="shell band grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <Reveal>
          <p className="eyebrow text-paper/50">Visit</p>
          <h2 className="mt-5 text-h2 text-paper">
            14 Mabini Street, <span className="em-serif">Poblacion</span>.
          </h2>
          <p className="mt-5 text-lead text-paper/70">{status.label}.</p>
        </Reveal>

        <Reveal delay={0.08}>
          <dl className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {DETAILS.map((item) => (
              <div key={item.label}>
                <dt className="text-[0.875rem] text-paper/50">{item.label}</dt>
                <dd className="mt-2 text-[1.125rem] text-paper">{item.value}</dd>
              </div>
            ))}
            <div>
              <dt className="text-[0.875rem] text-paper/50">Call</dt>
              <dd className="mt-2 text-[1.125rem] text-paper">
                <a
                  href="tel:+639170000000"
                  className="underline underline-offset-4 transition-colors hover:text-accent"
                >
                  0917 000 0000
                </a>
              </dd>
            </div>
          </dl>
        </Reveal>
      </div>
    </section>
  )
}
