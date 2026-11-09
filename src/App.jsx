import { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, Outlet, useLocation } from 'react-router-dom'
import { CartProvider } from './store/cart'
import { AuthProvider } from './store/auth'
import { useLenis, getLenis } from './lib/useLenis'
import { ACCESS } from './lib/access'
import { AnnouncementBar } from './components/layout/AnnouncementBar'
import { PillNav } from './components/layout/PillNav'
import { CartDrawer } from './components/layout/CartDrawer'
import { Footer } from './components/layout/Footer'
import { PageTransition } from './components/motion/PageTransition'
import { RequireRole } from './components/auth/RequireRole'
import Landing from './pages/Landing'

const Storefront = lazy(() => import('./pages/Storefront'))
const Menu = lazy(() => import('./pages/Menu'))
const Product = lazy(() => import('./pages/Product'))
const Checkout = lazy(() => import('./pages/Checkout'))
const OrderTracking = lazy(() => import('./pages/OrderTracking'))
const Account = lazy(() => import('./pages/Account'))
const CustomerHome = lazy(() => import('./pages/CustomerHome'))
const Login = lazy(() => import('./pages/Login'))
const NotFound = lazy(() => import('./pages/NotFound'))

const PointOfSale = lazy(() => import('./pages/staff/PointOfSale'))
const Inventory = lazy(() => import('./pages/staff/Inventory'))
const PrepQueue = lazy(() => import('./pages/staff/PrepQueue'))
const Dashboard = lazy(() => import('./pages/staff/Dashboard'))
const Reports = lazy(() => import('./pages/staff/Reports'))
const Employees = lazy(() => import('./pages/staff/Employees'))
const SalesHistory = lazy(() => import('./pages/staff/SalesHistory'))
const Products = lazy(() => import('./pages/staff/Products'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(0, { immediate: true })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function Fallback() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <span className="eyebrow text-muted">Warming the oven</span>
    </div>
  )
}

/**
 * The customer storefront: announcement bar, floating pill nav, storefront
 * footer, cart drawer, and Lenis smooth scroll.
 */
function SiteLayout() {
  const location = useLocation()
  useLenis()

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper"
      >
        Skip to content
      </a>

      <AnnouncementBar />
      <PillNav />
      <ScrollToTop />

      <main id="main">
        {/* Keyed so the entrance replays per route. Deliberately not wrapped
            in AnimatePresence: mode="wait" would gate mounting the next page
            on the previous one's exit animation, and a stalled animation
            would strand the user on the old view. */}
        <PageTransition key={location.pathname}>
          <Outlet />
        </PageTransition>
      </main>

      <Footer />
      <CartDrawer />
    </>
  )
}

/**
 * Pages that draw their own frame: the landing page, the sign-in pages and
 * the staff consoles. No storefront chrome; each page brings what it needs.
 */
function PlainLayout() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <div id="main">
        <Outlet />
      </div>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route element={<PlainLayout />}>
              <Route path="/" element={<Landing />} />
              {/* Keyed separately so moving between sign-in and sign-up starts
                  with a clean form instead of carrying the other page's state. */}
              <Route path="/login" element={<Login key="login" />} />
              <Route path="/register" element={<Login key="register" mode="register" />} />
            </Route>

            <Route element={<SiteLayout />}>
              <Route path="/shop" element={<Storefront />} />
              <Route
                path="/home"
                element={
                  <RequireRole allow={ACCESS.customer}>
                    <CustomerHome />
                  </RequireRole>
                }
              />
              <Route path="/menu" element={<Menu />} />
              <Route path="/menu/:slug" element={<Product />} />
              <Route
                path="/checkout"
                element={
                  <RequireRole allow={ACCESS.customer}>
                    <Checkout />
                  </RequireRole>
                }
              />
              <Route
                path="/orders"
                element={
                  <RequireRole allow={ACCESS.signedIn}>
                    <OrderTracking />
                  </RequireRole>
                }
              />
              <Route
                path="/orders/:id"
                element={
                  <RequireRole allow={ACCESS.signedIn}>
                    <OrderTracking />
                  </RequireRole>
                }
              />
              <Route path="/account" element={<Account />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route element={<PlainLayout />}>
              <Route
                path="/pos"
                element={
                  <RequireRole allow={ACCESS.pos}>
                    <PointOfSale />
                  </RequireRole>
                }
              />
              <Route
                path="/pos/sales"
                element={
                  <RequireRole allow={ACCESS.pos}>
                    <SalesHistory />
                  </RequireRole>
                }
              />
              <Route
                path="/staff"
                element={
                  <RequireRole allow={ACCESS.staff}>
                    <Inventory />
                  </RequireRole>
                }
              />
              <Route
                path="/staff/prep"
                element={
                  <RequireRole allow={ACCESS.staff}>
                    <PrepQueue />
                  </RequireRole>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireRole allow={ACCESS.admin}>
                    <Dashboard />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <RequireRole allow={ACCESS.admin}>
                    <Reports />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <RequireRole allow={ACCESS.admin}>
                    <Products />
                  </RequireRole>
                }
              />
              <Route
                path="/admin/employees"
                element={
                  <RequireRole allow={ACCESS.admin}>
                    <Employees />
                  </RequireRole>
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </CartProvider>
    </AuthProvider>
  )
}
