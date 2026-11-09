import { Link } from 'react-router-dom'
import { Wordmark } from '../../components/art/Wordmark'

const LINKS = [
  { to: '/menu', label: 'Order ahead' },
  { to: '/shop', label: 'Visit the shop' },
  { to: '/orders', label: 'Track an order' },
  { to: '/login', label: 'Sign in' },
]

export function LandingFooter() {
  return (
    <footer className="border-t border-paper/10">
      <div className="shell flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between">
        <div>
          <Link
            to="/"
            className="text-[1.6rem] font-medium tracking-[-0.04em] text-paper"
            aria-label="Hailey's Taste Bakery, home"
          >
            <Wordmark />
          </Link>
          <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-paper/55">
            A small bakery that mills, ferments and bakes on site, every morning.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3 text-[0.9375rem]">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-paper/70 transition-colors duration-200 hover:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="shell border-t border-paper/10 py-6 text-[0.8125rem] text-paper/45">
        Hailey&rsquo;s Taste Bakery. Product photography from{' '}
        <a
          href="https://unsplash.com"
          target="_blank"
          rel="noreferrer noopener"
          className="underline underline-offset-4 transition-colors hover:text-accent"
        >
          Unsplash
        </a>
        .
      </div>
    </footer>
  )
}
