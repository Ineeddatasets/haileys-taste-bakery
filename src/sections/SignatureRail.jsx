import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PRODUCTS } from '../api/mock/products'
import { api } from '../api'
import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { ProductCard } from '../components/ui/ProductCard'
import { Icon } from '../components/ui/Icon'

function signatures(products) {
  return products
    .filter((p) => p.featured)
    .concat(products.filter((p) => !p.featured).slice(0, 4))
}

export function SignatureRail() {
  const rail = useRef(null)
  // Live stock for the "left" badges; the bundled catalogue shows first.
  const [products, setProducts] = useState(PRODUCTS)
  useEffect(() => {
    api.listProducts().then(setProducts, () => {})
  }, [])
  const SIGNATURES = signatures(products)

  const nudge = (direction) => {
    const node = rail.current
    if (!node) return
    node.scrollBy({ left: direction * (node.clientWidth * 0.7), behavior: 'smooth' })
  }

  return (
    <section className="bg-ground-2 band overflow-hidden">
      <div className="shell">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-5 text-muted">On the counter today</p>
            <SplitText text="Signature *bakes*." className="text-h2" />
          </div>

          <Reveal delay={0.15} className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => nudge(-1)}
              className="grid h-12 w-12 place-items-center rounded-full border border-ink/20 transition-colors duration-300 hover:bg-ink hover:text-paper"
              aria-label="Scroll left"
            >
              <Icon name="chevronLeft" />
            </button>
            <button
              type="button"
              onClick={() => nudge(1)}
              className="grid h-12 w-12 place-items-center rounded-full border border-ink/20 transition-colors duration-300 hover:bg-ink hover:text-paper"
              aria-label="Scroll right"
            >
              <Icon name="chevronLeft" className="h-5 w-5 rotate-180" />
            </button>
          </Reveal>
        </div>
      </div>

      <div className="relative mt-12">
        <ul
          ref={rail}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 xl:px-[max(1.5rem,calc((100vw-96rem)/2+1.5rem))]"
        >
          {SIGNATURES.map((product, index) => (
            <li
              key={product.id}
              className="w-[76vw] shrink-0 snap-start sm:w-[42vw] lg:w-[26vw] xl:w-[21rem]"
            >
              <ProductCard product={product} priority={index < 3} />
            </li>
          ))}
          <li className="flex w-[76vw] shrink-0 snap-start items-center sm:w-[42vw] lg:w-[26vw] xl:w-[21rem]">
            <Link
              to="/menu"
              className="group flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-card border border-dashed border-ink/25 text-center transition-colors duration-300 hover:border-accent hover:bg-accent/5"
            >
              <span className="grid h-14 w-14 place-items-center rounded-full border border-ink/20 transition-colors duration-300 group-hover:border-accent group-hover:bg-accent group-hover:text-paper">
                <Icon name="arrow" />
              </span>
              <span className="text-[1.0625rem] font-medium tracking-[-0.02em]">
                See all {products.length} items
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  )
}
