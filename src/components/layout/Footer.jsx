import { Link } from 'react-router-dom'
import { Wordmark } from '../art/Wordmark'
import { GrainOverlay } from '../art/GrainOverlay'
import { SplitText } from '../motion/SplitText'
import { Reveal } from '../motion/Reveal'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

const COLUMNS = [
  {
    heading: 'Order',
    links: [
      { to: '/menu', label: 'Full menu' },
      { to: '/menu?category=bread', label: 'Bread' },
      { to: '/menu?category=cake', label: 'Celebration cakes' },
      { to: '/orders', label: 'Track an order' },
    ],
  },
  {
    heading: 'Shop',
    links: [
      { to: '/menu', label: 'Visit us' },
      { to: '/menu', label: 'Wholesale' },
      { to: '/menu', label: 'Catering' },
      { to: '/account', label: 'Your account' },
    ],
  },
  {
    heading: 'More',
    links: [
      { to: '/shop', label: 'Our story' },
      { to: '/shop', label: 'Journal' },
      { to: '/', label: 'About the bakery' },
      { to: '/menu', label: 'Allergen guide' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <GrainOverlay opacity={0.1} className="mix-blend-overlay" />

      <div
        className="pointer-events-none absolute -bottom-1/3 left-1/2 h-[60vw] w-[60vw] -translate-x-1/2 rounded-full blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(200,69,47,0.4), transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="shell relative">
        <div className="band border-b border-paper/12">
          <SplitText
            text="Taste it *yourself*."
            className="text-display max-w-[16ch]"
            as="h2"
          />
          <Reveal delay={0.15} className="mt-10 flex flex-wrap items-center gap-4">
            <Button to="/menu" variant="accent" size="lg" icon="arrow" magnetic>
              Start an order
            </Button>
            <Button href="tel:+639170000000" variant="ghostLight" size="lg">
              Call the shop
            </Button>
          </Reveal>
        </div>

        <div className="grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link
              to="/shop"
              className="text-[1.6rem] font-medium tracking-[-0.04em]"
              aria-label="Hailey's Taste Bakery, home"
            >
              <Wordmark />
            </Link>
            <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-paper/60">
              A small bakery that mills, ferments, and bakes on site. Everything you see was made
              this morning.
            </p>
            <div className="mt-6 space-y-2 text-[0.875rem] text-paper/60">
              <p className="flex items-center gap-2">
                <Icon name="clock" className="h-4 w-4" />
                Daily, 6:00 AM to 6:00 PM
              </p>
              <p className="flex items-center gap-2">
                <Icon name="pin" className="h-4 w-4" />
                14 Mabini Street, Poblacion
              </p>
            </div>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.heading} aria-label={column.heading}>
              <h3 className="eyebrow text-paper/40">{column.heading}</h3>
              <ul className="mt-5 space-y-3">
                {column.links.map((link, i) => (
                  <li key={link.label + i}>
                    <Link
                      to={link.to}
                      className="text-[0.9375rem] text-paper/70 transition-colors duration-200 hover:text-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-t border-paper/12 py-8 text-[0.8125rem] text-paper/45 sm:flex-row sm:items-center sm:justify-between">
          <p>Hailey&rsquo;s Taste Bakery. Baked fresh, every single morning.</p>
          <p>
            Front end demo. Product data is mocked until the API is connected, and product
            photography comes from{' '}
            <a
              href="https://unsplash.com"
              target="_blank"
              rel="noreferrer noopener"
              className="underline underline-offset-4 transition-colors hover:text-accent"
            >
              Unsplash
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  )
}
