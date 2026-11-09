import { startTransition } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { api } from '../api'
import { canAccess } from './access'

/**
 * Signs out from anywhere in the storefront.
 *
 * Public pages such as the menu, a product or checkout keep the visitor where
 * they are. A page that needs a signed-in role, such as the customer home,
 * would otherwise bounce them straight to the sign-in form, so they land on
 * the storefront front page instead.
 */
export function useSignOut() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return () => {
    // One transition for both updates. The router applies navigation as a
    // transition, so an ordinary sign-out rendered first, the page guard saw
    // a signed-out visitor on a protected page, and it redirected to the
    // sign-in form ahead of the move to the storefront.
    api.logout()
    startTransition(() => {
      if (!canAccess(pathname, null)) navigate('/shop', { replace: true })
      signOut()
    })
  }
}
