import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api'
import { CATEGORIES } from '../api/mock/products'
import { cn } from '../lib/cn'
import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { ProductCard } from '../components/ui/ProductCard'
import { Icon } from '../components/ui/Icon'
import { GrainOverlay } from '../components/art/GrainOverlay'

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'priceAsc', label: 'Price, low to high' },
  { id: 'priceDesc', label: 'Price, high to low' },
  { id: 'rating', label: 'Best rated' },
  { id: 'name', label: 'A to Z' },
]

export default function Menu() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? 'all'
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('featured')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let live = true
    setLoading(true)
    api.listProducts({ category, query, sort }).then((result) => {
      if (!live) return
      setItems(result)
      setLoading(false)
    })
    return () => {
      live = false
    }
  }, [category, query, sort])

  const setCategory = (id) => {
    const next = new URLSearchParams(params)
    if (id === 'all') next.delete('category')
    else next.set('category', id)
    setParams(next, { replace: true })
  }

  const heading = useMemo(
    () => CATEGORIES.find((c) => c.id === category)?.label ?? 'Everything',
    [category],
  )

  return (
    <>
      <header className="relative overflow-hidden bg-ink pb-16 pt-36 text-paper sm:pb-20 sm:pt-44">
        <GrainOverlay opacity={0.1} className="mix-blend-overlay" />
        <div
          className="pointer-events-none absolute -right-20 -top-32 h-[38rem] w-[38rem] rounded-full blur-[120px]"
          style={{ background: 'radial-gradient(circle, rgba(232,163,61,0.35), transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="shell relative">
          <p className="eyebrow mb-6 text-paper/45">Today at the counter</p>
          <SplitText text="The *menu*." as="h1" inView={false} className="text-display" />
          <p className="mt-8 max-w-lg text-lead text-paper/65">
            Everything here comes out of the oven this morning. Stock counts are live, and popular
            items are usually gone by eleven.
          </p>
        </div>
      </header>

      <div className="sticky top-0 z-40 border-b border-line bg-ground/85 backdrop-blur-xl">
        <div className="shell flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto px-1 py-1">
            {CATEGORIES.map((c) => {
              const active = c.id === category
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      'relative whitespace-nowrap rounded-full px-4 py-2.5 text-[0.875rem] transition-colors duration-300',
                      active ? 'text-paper' : 'text-ink/60 hover:text-ink',
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="category-pill"
                        className="absolute inset-0 rounded-full bg-ink"
                        transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                      />
                    ) : null}
                    <span className="relative">{c.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the menu"
                aria-label="Search the menu"
                className="h-11 w-full rounded-full border border-line bg-paper pl-11 pr-4 text-[0.875rem] placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:w-56"
              />
            </div>
            <label className="sr-only" htmlFor="menu-sort">
              Sort items
            </label>
            <select
              id="menu-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-11 rounded-full border border-line bg-paper px-4 text-[0.875rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <section className="shell py-14 sm:py-20">
        <Reveal className="mb-10 flex items-baseline justify-between gap-4">
          <h2 className="text-h3">{heading}</h2>
          <p className="text-[0.875rem] text-muted" aria-live="polite">
            {loading ? 'Loading' : items.length + ' item' + (items.length === 1 ? '' : 's')}
          </p>
        </Reveal>

        {loading ? (
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="animate-pulse">
                <div className="aspect-square rounded-card bg-ground-2" />
                <div className="mt-4 h-4 w-2/3 rounded bg-ground-2" />
                <div className="mt-2 h-3 w-1/2 rounded bg-ground-2" />
              </li>
            ))}
          </ul>
        ) : items.length === 0 ? (
          <div className="rounded-card border border-dashed border-line py-24 text-center">
            <p className="text-lead text-muted">Nothing matches that search.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCategory('all')
              }}
              className="mt-4 text-[0.9375rem] font-medium text-accent underline underline-offset-4"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <motion.ul
            layout
            className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {items.map((product, i) => (
                <motion.li
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.5,
                    delay: Math.min(i * 0.04, 0.32),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {/* two rows at the widest grid, so the first screenful of
                      photography is present rather than fading in */}
                  <ProductCard product={product} priority={i < 8} />
                </motion.li>
              ))}
          </motion.ul>
        )}
      </section>
    </>
  )
}
