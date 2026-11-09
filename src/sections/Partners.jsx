import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { PartnerMark, PARTNER_GLYPHS } from '../components/art/Wordmark'
import { useReducedMotion } from '../lib/useReducedMotion'

const PARTNERS = [
  { name: 'Santoval Mill', glyph: PARTNER_GLYPHS.mill },
  { name: 'Ridgeline Farm', glyph: PARTNER_GLYPHS.farm },
  { name: 'Batangas Bean Co.', glyph: PARTNER_GLYPHS.bean },
  { name: 'Marisol Creamery', glyph: PARTNER_GLYPHS.dairy },
  { name: 'Wildflower Apiary', glyph: PARTNER_GLYPHS.honey },
]

export function Partners() {
  const reduced = useReducedMotion()
  const loop = [...PARTNERS, ...PARTNERS]

  return (
    <section className="border-y border-line bg-ground-2/60 py-16 sm:py-20">
      <div className="shell">
        <Reveal>
          <p className="max-w-2xl text-lead text-ink/70">
            <span className="em-serif text-ink">Sourced close to home.</span> The mills, farms and
            creameries whose names belong on this menu as much as ours does.
          </p>
        </Reveal>
      </div>

      <div
        className="relative mt-12 overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        <div
          className="flex w-max gap-14 pr-14"
          style={{ animation: reduced ? undefined : 'marquee 34s linear infinite' }}
        >
          {loop.map((partner, i) => (
            <PartnerMark key={partner.name + i} name={partner.name} glyph={partner.glyph} />
          ))}
        </div>
      </div>
    </section>
  )
}

export function Testimonial() {
  return (
    <section className="band">
      <div className="shell max-w-4xl">
        <Reveal>
          <blockquote>
            <SplitText
              text="They sell out by *eleven* and I have made peace with waking up early."
              className="text-h2"
              as="p"
            />
            <footer className="mt-10 flex items-center gap-4 border-t border-ink/15 pt-6">
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-[0.9375rem] font-medium text-paper"
                aria-hidden="true"
              >
                RD
              </span>
              <div>
                <p className="font-medium tracking-[-0.01em]">Renata Dimalanta</p>
                <p className="text-[0.875rem] text-muted">
                  Food editor, six years a Tuesday regular
                </p>
              </div>
            </footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  )
}
