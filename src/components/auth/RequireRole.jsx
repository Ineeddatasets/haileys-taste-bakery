import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import { ROLES } from '../../api/mock/ops'
import { Button } from '../ui/Button'
import { PastryArt } from '../art/PastryArt'

/**
 * Gate for pages that belong to a role: the staff consoles and the customer
 * home page. Signed out sends you to sign-in and remembers where you were
 * headed; signed in with the wrong role gets an explanation rather than a
 * silent redirect, so nobody wonders why a link they were sent does nothing.
 */
export function RequireRole({ allow, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!allow.includes(user.role)) {
    const home = ROLES[user.role]?.home ?? '/'
    const isCustomer = user.role === 'customer'
    return (
      <div className="shell grid min-h-[80svh] place-items-center py-24 text-center">
        <div>
          <PastryArt shape="boule" palette="rye" className="mx-auto w-36 opacity-60" />
          <h1 className="mt-9 text-h2">This page is not for your account.</h1>
          <p className="mx-auto mt-5 max-w-md text-lead text-muted">
            You are signed in as {ROLES[user.role]?.label.toLowerCase()}.
            {isCustomer ? '' : ' Ask a manager to change your role if you need access here.'}
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button to={home} size="lg" variant="accent" magnetic>
              {isCustomer ? 'Go to your home page' : 'Back to your console'}
            </Button>
            <Button to="/login" size="lg" variant="outline">
              Switch account
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return children
}
