import { PRODUCTS } from '../../api/mock/products'
import { SplitText } from '../../components/motion/SplitText'
import { Reveal } from '../../components/motion/Reveal'
import { ProductImage } from '../../components/art/ProductImage'

const bySlug = (slug) => PRODUCTS.find((p) => p.slug === slug)

const STEPS = [
  {
    title: "Choose from this morning's bake",
    body: 'Everything on the menu came out of the oven today, with live stock counts.',
    product: bySlug('cinnamon-morning-roll'),
  },
  {
    title: 'We schedule it for you',
    body: 'Choose pickup or delivery within the city. Our kitchen sets the time and texts it to you.',
    product: bySlug('morning-baguette'),
  },
  {
    title: 'Collect it warm',
    body: 'Follow the order from the oven to the counter, then pick it up under your name.',
    product: bySlug('country-sourdough'),
  },
]

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-paper/10">
      <div className="shell band">
        <SplitText text="Ordering takes a *minute*." className="max-w-[18ch] text-h2 text-paper" />

        <ol className="mt-14">
          {STEPS.map((step, i) => (
            <li key={step.title} className="border-t border-paper/12">
              <Reveal
                delay={i * 0.06}
                className="grid items-center gap-6 py-8 sm:grid-cols-[1fr_auto] sm:gap-10 sm:py-10"
              >
                <div>
                  <h3 className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.1] tracking-[-0.03em] text-paper">
                    {step.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-paper/65">
                    {step.body}
                  </p>
                </div>
                <ProductImage
                  photo={step.product.photo}
                  shape={step.product.shape}
                  palette={step.product.palette}
                  alt={step.product.name}
                  width={480}
                  surface="bg-ink-soft"
                  className="aspect-[4/3] w-full sm:w-56"
                />
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
