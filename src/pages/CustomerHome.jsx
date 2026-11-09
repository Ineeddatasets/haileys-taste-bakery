import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { PRODUCTS, CATEGORIES } from '../api/mock/products'
import { useAuth } from '../store/auth'
import { useCart, cartLine } from '../store/cart'
import { cn, formatPrice, formatDate } from '../lib/cn'
import { OPEN_AT, CLOSE_AT, toMinutes, useMinutesNow } from '../lib/bakeClock'
import { SplitText } from '../components/motion/SplitText'
import { Reveal, RevealGroup, RevealItem } from '../components/motion/Reveal'
import { GrainOverlay } from '../components/art/GrainOverlay'
import { ProductImage, ProductThumb } from '../components/art/ProductImage'
import { ProductCard } from '../components/ui/ProductCard'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'

function SectionLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 text-[0.9375rem] font-medium transition-colors hover:text-accent"
    >
      {children}
      <Icon
        name="arrowUpRight"
        className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
    </Link>
  )
}

/**
 * The page a signed-in customer lands on. The marketing landing page sells
 * the bakery to strangers; this one is for someone who already shops here,
 * so it leads with what they came back for: what is fresh right now, where
 * their order is, and a one-tap way to repeat what they had last time.
 */
export default function CustomerHome() {
  const { user } = useAuth()
  const { add } = useCart()
  const minutes = useMinutesNow()
  const [orders, setOrders] = useState(null)
  const [active, setActive] = useState(null)
  // Live catalogue for stock and sold-out states; the bundled one is shown
  // until it arrives so the page never renders empty.
  const [liveCatalog, setLiveCatalog] = useState(null)
  const catalog = liveCatalog ?? PRODUCTS

  useEffect(() => {
    api.listProducts().then(setLiveCatalog, () => {})
  }, [])

  useEffect(() => {
    let live = true
    api.listOrders().then(async (list) => {
      if (!live) return
      setOrders(list)
      const latest = list[0]
      if (!latest) return
      try {
        const detail = await api.getOrder(latest.id)
        if (live && detail.stageIndex < detail.stages.length - 1) setActive(detail)
      } catch {
        /* the order is no longer in storage; there is nothing to track */
      }
    })
    return () => {
      live = false
    }
  }, [])

  const open = minutes >= OPEN_AT && minutes < CLOSE_AT
  const status = open
    ? 'Open now, closes at 6:00 PM'
    : minutes < OPEN_AT
      ? 'Opens at 6:00 AM'
      : 'Closed, opens tomorrow at 6:00 AM'
  const greeting =
    minutes < 5 * 60 ? 'Good evening' : minutes < 12 * 60 ? 'Good morning' : minutes < 18 * 60 ? 'Good afternoon' : 'Good evening'
  const firstName = user.name.split(' ')[0]

  const fresh = useMemo(() => {
    const timed = catalog.filter((p) => p.bakeTime !== 'All day')
    const baked = timed
      .filter((p) => toMinutes(p.bakeTime) <= minutes)
      .sort((a, b) => toMinutes(b.bakeTime) - toMinutes(a.bakeTime))
    if (open && baked.length >= 4) {
      return { title: 'Just out of the *oven*.', note: 'Most recent bakes first', items: baked.slice(0, 4) }
    }
    const inOrder = [...timed].sort((a, b) => toMinutes(a.bakeTime) - toMinutes(b.bakeTime))
    const later = open ? inOrder.filter((p) => toMinutes(p.bakeTime) > minutes) : inOrder
    return {
      title: open ? 'Coming out *next*.' : minutes < OPEN_AT ? 'Coming out this *morning*.' : 'First out *tomorrow*.',
      note: 'In bake order',
      items: (later.length >= 4 ? later : inOrder).slice(0, 4),
    }
  }, [catalog, minutes, open])

  const lastOrder = orders?.[0] ?? null

  const usual = useMemo(() => {
    if (!orders?.length) return null
    const counts = new Map()
    orders.forEach((order) =>
      order.items.forEach((line) => {
        counts.set(line.productId, (counts.get(line.productId) ?? 0) + line.qty)
      }),
    )
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
    if (!top) return null
    const [productId, times] = top
    const product = catalog.find((p) => p.id === productId)
    return product ? { product, times } : null
  }, [catalog, orders])

  const spotlight = usual?.product ?? catalog.find((p) => p.featured) ?? catalog[0]

  const tiles = CATEGORIES.filter((c) => c.id !== 'all').map((category) => {
    const inCategory = catalog.filter((p) => p.category === category.id)
    return {
      ...category,
      count: inCategory.length,
      product: inCategory.find((p) => p.featured) ?? inCategory[0],
    }
  })

  const intro =
    orders === null
      ? 'Everything below comes out of the oven today.'
      : orders.length
        ? 'Welcome back. You have placed ' +
          orders.length +
          (orders.length === 1 ? ' order' : ' orders') +
          ' with us, and your last one is ready to repeat below.'
        : 'Your first box is a few taps away. Everything below comes out of the oven today.'

  return (
    <>
      <header className="relative overflow-hidden bg-ink pb-16 pt-36 text-paper sm:pb-24 sm:pt-44">
        <GrainOverlay opacity={0.1} className="mix-blend-overlay" />
        <div
          className="pointer-events-none absolute -right-24 -top-40 h-[40rem] w-[40rem] rounded-full blur-[130px]"
          style={{ background: 'radial-gradient(circle, rgba(200,69,47,0.42), transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="shell relative">
          <p className="eyebrow mb-6 flex items-center gap-2.5 text-paper/60">
            <span
              className={cn('h-2 w-2 rounded-full', open ? 'bg-[#6FCF8E]' : 'bg-paper/40')}
              aria-hidden="true"
            />
            {status}
          </p>
          <SplitText
            text={greeting + ', *' + firstName + '*.'}
            as="h1"
            inView={false}
            className="max-w-[14ch] text-[clamp(2.75rem,8vw,6.5rem)] leading-[0.9] tracking-[-0.04em]"
          />
          <div className="mt-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-md text-lead text-paper/70">{intro}</p>
            <div className="flex flex-wrap gap-3">
              <Button to="/menu" variant="accent" size="lg" icon="arrow" magnetic>
                Start an order
              </Button>
              <Button to="/orders" variant="ghostLight" size="lg">
                Track an order
              </Button>
            </div>
          </div>
        </div>
      </header>

      {active ? (
        <section className="shell relative z-10 -mt-8 sm:-mt-12" aria-label="Order in progress">
          <Link
            to={'/orders/' + active.id}
            className="group block rounded-card border border-line bg-paper p-5 shadow-[0_24px_60px_-30px_rgba(27,21,18,0.55)] transition-colors duration-300 hover:border-ink/30 sm:p-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="eyebrow text-muted">
                  Order {active.id} &middot; {active.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}{' '}
                  {active.slot ? active.slot : 'time to be confirmed'}
                </p>
                <p className="mt-2 text-h3">{active.stages[active.stageIndex].label}</p>
                <p className="mt-1 text-[0.9375rem] text-muted">
                  {active.stages[active.stageIndex].blurb}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 text-[0.875rem] font-medium">
                Track
                <Icon
                  name="arrow"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </span>
            </div>
            <ol
              className="mt-6 grid gap-2"
              style={{ gridTemplateColumns: 'repeat(' + active.stages.length + ', minmax(0, 1fr))' }}
            >
              {active.stages.map((stage, i) => (
                <li key={stage.id}>
                  <span
                    className={cn(
                      'block h-1.5 rounded-full',
                      i <= active.stageIndex ? 'bg-accent' : 'bg-line',
                    )}
                  />
                  <span
                    className={cn(
                      'mt-2 hidden text-[0.75rem] sm:block',
                      i <= active.stageIndex ? 'text-ink' : 'text-muted',
                    )}
                  >
                    {stage.label}
                  </span>
                </li>
              ))}
            </ol>
          </Link>
        </section>
      ) : null}

      <section className="shell band">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-4 text-muted">{fresh.note}</p>
            <SplitText text={fresh.title} className="text-h2" />
          </div>
          <SectionLink to="/menu">Full menu</SectionLink>
        </div>
        <RevealGroup
          className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4"
          stagger={0.08}
        >
          {fresh.items.map((product) => (
            <RevealItem key={product.id}>
              <ProductCard product={product} priority compact />
            </RevealItem>
          ))}
        </RevealGroup>
      </section>

      <section className="bg-ground-2">
        <div className="shell band grid gap-5 lg:grid-cols-[1.35fr_1fr]">
          <Reveal className="h-full">
            <div className="flex h-full flex-col rounded-card border border-line bg-paper p-6 sm:p-8">
              {orders === null ? (
                <p className="eyebrow text-muted">Loading your orders</p>
              ) : lastOrder ? (
                <>
                  <p className="eyebrow text-muted">From {formatDate(lastOrder.placedAt)}</p>
                  <h2 className="mt-4 text-h3">
                    Order it <span className="em-serif">again</span>.
                  </h2>
                  <ul className="mt-6 flex-1 divide-y divide-line">
                    {lastOrder.items.map((line) => (
                      <li key={line.productId + ':' + line.sizeId} className="flex items-center gap-4 py-3">
                        <ProductThumb
                          photo={line.photo ?? catalog.find((p) => p.id === line.productId)?.photo}
                          shape={line.shape}
                          palette={line.palette}
                          alt=""
                          className="h-14 w-14"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{line.name}</p>
                          <p className="text-[0.8125rem] text-muted">
                            {line.sizeLabel} &middot; {line.qty}
                          </p>
                        </div>
                        <span className="shrink-0 text-[0.9375rem] tabular-nums">
                          {formatPrice(line.unitPrice * line.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                    <span className="text-[0.9375rem] text-muted">
                      {lastOrder.items.reduce((sum, line) => sum + line.qty, 0)} items
                    </span>
                    <Button
                      variant="solid"
                      icon="cart"
                      onClick={() =>
                        lastOrder.items.forEach((line) =>
                          add({
                            ...line,
                            photo:
                              line.photo ?? catalog.find((p) => p.id === line.productId)?.photo,
                            stock: catalog.find((p) => p.id === line.productId)?.stock,
                            units: catalog
                              .find((p) => p.id === line.productId)
                              ?.sizes.find((z) => z.id === line.sizeId)?.units,
                          }),
                        )
                      }
                    >
                      Add all to cart
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="eyebrow text-muted">No orders yet</p>
                  <h2 className="mt-4 text-h3">
                    Your first <span className="em-serif">box</span>.
                  </h2>
                  <p className="mt-4 max-w-md flex-1 text-[0.9375rem] leading-relaxed text-muted">
                    Once you order, the whole box shows up here so you can repeat it in one tap.
                    Most people start with a croissant and a loaf for the week.
                  </p>
                  <Button to="/menu" className="mt-6 self-start" icon="arrow">
                    Browse the menu
                  </Button>
                </>
              )}
            </div>
          </Reveal>

          <Reveal className="h-full" delay={0.08}>
            <div className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-paper">
              <ProductImage
                photo={spotlight.photo}
                shape={spotlight.shape}
                palette={spotlight.palette}
                alt={spotlight.name}
                width={700}
                rounded="rounded-none"
                className="aspect-[4/3] w-full"
              />
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="eyebrow text-muted">
                  {usual
                    ? 'Your usual, ordered ' + usual.times + (usual.times === 1 ? ' time' : ' times')
                    : 'Where most people start'}
                </p>
                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <h2 className="text-h3">{spotlight.name}</h2>
                  <span className="shrink-0 tabular-nums text-ink/70">
                    {formatPrice(spotlight.price)}
                  </span>
                </div>
                <p className="mt-2 flex-1 text-[0.9375rem] text-muted">{spotlight.tagline}</p>
                <Button
                  variant="accent"
                  icon="plus"
                  className="mt-6 self-start"
                  onClick={() => add(cartLine(spotlight, spotlight.sizes[0]))}
                >
                  Add one to cart
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="shell band">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <SplitText text="Shop by *craving*." className="text-h2" />
          <SectionLink to="/menu">Everything</SectionLink>
        </div>
        <RevealGroup className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-5" stagger={0.06}>
          {tiles.map((tile, i) => (
            <RevealItem key={tile.id} className={cn(i === tiles.length - 1 && 'col-span-2 md:col-span-1')}>
              <Link
                to={'/menu?category=' + tile.id}
                className="group relative block overflow-hidden rounded-card"
              >
                <ProductImage
                  photo={tile.product.photo}
                  shape={tile.product.shape}
                  palette={tile.product.palette}
                  alt=""
                  width={420}
                  rounded="rounded-none"
                  className={cn(
                    'w-full',
                    i === tiles.length - 1 ? 'aspect-[3/2] md:aspect-[3/4]' : 'aspect-[3/4]',
                  )}
                  imgClassName="transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 p-4 text-paper">
                  <span className="min-w-0">
                    <span className="block text-[1.125rem] font-medium tracking-[-0.02em]">
                      {tile.label}
                    </span>
                    <span className="text-[0.75rem] text-paper/70">{tile.count} items</span>
                  </span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper/15 backdrop-blur-sm transition-colors duration-300 group-hover:bg-accent">
                    <Icon name="arrow" className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </section>

      <section className="border-t border-line bg-paper">
        <div className="shell band grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-end">
          <Reveal>
            <p className="eyebrow text-muted">Picking up</p>
            <h2 className="mt-5 text-h2">
              14 Mabini Street, <span className="em-serif">Poblacion</span>.
            </h2>
            <p className="mt-5 max-w-sm text-lead text-ink/65">
              Daily from 6:00 AM to 6:00 PM. Pickup orders wait at the counter under your name.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="eyebrow text-muted">How pickup works</p>
            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ['Order', 'Choose from the menu and pay online or at the counter.'],
                ['We schedule it', 'The kitchen sets your time and sends it by email and text.'],
                ['Collect it warm', 'Your order waits at the counter under your name.'],
              ].map(([title, body], i) => (
                <li key={title} className="rounded-card border border-line p-4">
                  <span className="text-[0.75rem] tabular-nums text-muted">0{i + 1}</span>
                  <p className="mt-1 font-medium">{title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">{body}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>
    </>
  )
}
