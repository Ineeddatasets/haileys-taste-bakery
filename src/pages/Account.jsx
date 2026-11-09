import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../store/auth'
import { ROLES } from '../api/mock/ops'
import { formatPrice } from '../lib/cn'
import { SplitText } from '../components/motion/SplitText'
import { Reveal } from '../components/motion/Reveal'
import { ProductThumb } from '../components/art/ProductImage'
import { PastryArt } from '../components/art/PastryArt'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Icon } from '../components/ui/Icon'

export default function Account() {
  const [orders, setOrders] = useState(null)
  const { user, isStaff, signOut } = useAuth()
  const signedIn = Boolean(user)

  useEffect(() => {
    api.listOrders().then(setOrders)
  }, [])

  if (!signedIn) {
    return (
      <div className="shell grid min-h-[80svh] place-items-center py-32 text-center">
        <div>
          <PastryArt shape="macaron" palette="berry" className="mx-auto w-40 opacity-70" />
          <h1 className="mt-10 text-h2">Sign in to see your orders.</h1>
          <p className="mx-auto mt-5 max-w-sm text-lead text-muted">
            Your order history, saved details, and one-tap reordering live behind an account.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button to="/login" size="lg" variant="accent" magnetic>
              Sign in
            </Button>
            <Button to="/register" size="lg" variant="outline">
              Create an account
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="shell pb-24 pt-36 sm:pt-44">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <SplitText text="Your *orders*." as="h1" inView={false} className="text-h2" />
          <p className="mt-4 text-[0.9375rem] text-muted">
            Signed in as {user.name} &middot; {ROLES[user.role]?.label}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isStaff ? (
            <Button to={ROLES[user.role].home} icon="arrow">
              Open {ROLES[user.role].label.toLowerCase()} console
            </Button>
          ) : null}
          <Button variant="outline" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>

      {orders === null ? (
        <p className="mt-12 eyebrow text-muted">Loading</p>
      ) : orders.length === 0 ? (
        <Reveal>
          <div className="mt-12 rounded-card border border-dashed border-line py-24 text-center">
            <p className="text-lead text-muted">No orders yet.</p>
            <Button to="/menu" className="mt-6" icon="arrow">
              Browse the menu
            </Button>
          </div>
        </Reveal>
      ) : (
        <ul className="mt-12 grid gap-5 lg:grid-cols-2">
          {orders.map((order, i) => (
            <Reveal as="li" key={order.id} delay={i * 0.06}>
              <Link
                to={'/orders/' + order.id}
                className="group flex h-full flex-col rounded-card border border-line bg-paper/60 p-6 transition-colors duration-300 hover:border-ink/30"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium tabular-nums">{order.id}</p>
                    <p className="mt-1 text-[0.875rem] text-muted">
                      {new Date(order.placedAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <Badge tone="accent">{order.fulfilment}</Badge>
                </div>

                <ul className="mt-6 flex flex-wrap gap-2">
                  {order.items.slice(0, 5).map((line, k) => (
                    <li key={k}>
                      <ProductThumb
                        photo={line.photo}
                        shape={line.shape}
                        palette={line.palette}
                        alt={line.name}
                        className="h-12 w-12"
                      />
                    </li>
                  ))}
                  {order.items.length > 5 ? (
                    <li className="grid h-12 w-12 place-items-center rounded-lg bg-ground-2 text-[0.8125rem] text-muted">
                      +{order.items.length - 5}
                    </li>
                  ) : null}
                </ul>

                <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                  <span className="text-[0.9375rem] tabular-nums">{formatPrice(order.total)}</span>
                  <span className="flex items-center gap-2 text-[0.875rem] text-muted transition-colors group-hover:text-ink">
                    Track
                    <Icon
                      name="arrow"
                      className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  )
}
