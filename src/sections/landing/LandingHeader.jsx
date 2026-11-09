import { Link } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import { ROLES } from '../../api/mock/ops'
import { scrollToId } from '../../lib/useLenis'
import { Wordmark } from '../../components/art/Wordmark'
import { Button } from '../../components/ui/Button'

const ANCHORS = [
  { id: 'counters', label: 'The bakery' },
  { id: 'how', label: 'How ordering works' },
  { id: 'visit', label: 'Visit' },
]

export function LandingHeader() {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-paper/10 bg-ink/80 backdrop-blur-xl">
      <div className="shell flex h-16 items-center justify-between gap-6">
        <Link
          to="/"
          className="text-[1.3rem] font-medium tracking-[-0.04em] text-paper"
          aria-label="Hailey's Taste Bakery, home"
        >
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          {ANCHORS.map((anchor) => (
            <button
              key={anchor.id}
              type="button"
              onClick={() => scrollToId(anchor.id)}
              className="rounded-full px-3.5 py-2 text-[0.875rem] text-paper/65 transition-colors duration-200 hover:text-paper"
            >
              {anchor.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <Link
              to={ROLES[user.role]?.home ?? '/'}
              className="hidden rounded-full px-3.5 py-2 text-[0.875rem] text-paper/75 transition-colors duration-200 hover:text-paper sm:inline-block"
            >
              {user.role === 'customer' ? 'Your home' : 'Your console'}
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-full px-3.5 py-2 text-[0.875rem] text-paper/75 transition-colors duration-200 hover:text-paper"
            >
              Sign in
            </Link>
          )}
          <Button to="/menu" variant="accent" size="sm" icon="arrow">
            Order ahead
          </Button>
        </div>
      </div>
    </header>
  )
}
