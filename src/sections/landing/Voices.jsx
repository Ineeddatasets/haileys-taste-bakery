import { Reveal } from '../../components/motion/Reveal'
import { ProductImage } from '../../components/art/ProductImage'

export function Voices() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <ProductImage
          photo="photo-1599819055803-717bba43890f"
          shape="baguette"
          palette="butter"
          alt=""
          width={1600}
          rounded="rounded-none"
          surface="bg-ink-soft"
          className="h-full w-full"
        />
      </div>
      <div className="absolute inset-0 -z-10 bg-ink/70" aria-hidden="true" />

      <div className="shell flex min-h-[70svh] items-end py-24">
        <Reveal>
          <figure className="max-w-3xl">
            <blockquote className="text-[clamp(1.75rem,3.8vw,3.25rem)] leading-[1.15] tracking-[-0.03em] text-paper">
              <p>
                “They sell out by eleven, so I order the night before and walk in to a warm box.”
              </p>
            </blockquote>
            <figcaption className="mt-8 text-[0.9375rem] text-paper/70">
              Renata Dimalanta, food editor and Tuesday regular
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}
