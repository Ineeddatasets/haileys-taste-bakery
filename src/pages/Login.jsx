import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { api, SHOW_DEMO, USE_MOCK } from '../api'
import { ROLES, DEMO_ACCOUNTS, DEMO_PASSWORD, findEmployeeByEmail } from '../api/mock/ops'
import { useAuth } from '../store/auth'
import { canAccess, roleForPath } from '../lib/access'
import { useMinutesNow, shopStatus, nextBake } from '../lib/bakeClock'
import { cn } from '../lib/cn'
import { PhotoWall } from '../components/art/PhotoWall'
import { ProductThumb } from '../components/art/ProductImage'
import { SplitText } from '../components/motion/SplitText'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Icon } from '../components/ui/Icon'
import { Wordmark } from '../components/art/Wordmark'

const ROLE_OPTIONS = [
  { id: 'customer', label: 'Customer', icon: 'bag' },
  { id: 'cashier', label: 'Cashier', icon: 'cart' },
  { id: 'staff', label: 'Store staff', icon: 'clock' },
  { id: 'manager', label: 'Manager', icon: 'spark' },
]

const DESTINATION = {
  customer: 'your home page',
  cashier: 'the point of sale',
  staff: 'the inventory console',
  manager: 'the manager dashboard',
}

function demoRoleFor(email) {
  const needle = email.trim().toLowerCase()
  if (!needle) return null
  return Object.keys(DEMO_ACCOUNTS).find((role) => DEMO_ACCOUNTS[role].email === needle) ?? null
}

/** The side panel: the morning bake drifting past, and what comes out next. */
function OvenPanel() {
  const minutes = useMinutesNow()
  const status = shopStatus(minutes)
  const { product, tomorrow } = nextBake(minutes)

  return (
    // Pinned to the viewport. Left to stretch, it grew with the sign-in form
    // and its bottom-aligned headline and live card fell below the fold on
    // shorter screens.
    <div className="relative hidden overflow-hidden bg-ink lg:sticky lg:top-0 lg:block lg:h-[100svh] lg:self-start">
      <div className="absolute inset-0">
        <PhotoWall columns={3} speed={70} className="h-full w-full" />
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25"
        aria-hidden="true"
      />
      <div className="relative flex h-full flex-col justify-end gap-8 p-12 xl:p-14">
        <div className="max-w-sm rounded-card border border-paper/15 bg-ink/60 p-5 shadow-[inset_0_1px_0_rgba(255,252,247,0.08)] backdrop-blur-xl">
          <p className="flex items-center gap-2 text-[0.8125rem] text-paper/70">
            <span
              className={cn('h-2 w-2 rounded-full', status.open ? 'bg-[#6FCF8E]' : 'bg-paper/40')}
              aria-hidden="true"
            />
            {status.label}
          </p>
          <div className="mt-4 flex items-center gap-4">
            <ProductThumb
              photo={product.photo}
              shape={product.shape}
              palette={product.palette}
              alt=""
              surface="bg-ink-soft"
              className="h-16 w-16"
            />
            <div className="min-w-0">
              <p className="text-[0.8125rem] text-paper/60">Next out of the oven</p>
              <p className="truncate text-[1.125rem] font-medium text-paper">{product.name}</p>
              <p className="text-[0.875rem] tabular-nums text-paper/70">
                {(tomorrow ? 'Tomorrow at ' : 'At ') + product.bakeTime}
              </p>
            </div>
          </div>
        </div>
        <p className="max-w-md text-h2 text-paper">
          Order ahead, collect it <span className="em-serif">warm</span>.
        </p>
      </div>
    </div>
  )
}

function AlreadySignedIn({ user, intended, onSwitch }) {
  const home = ROLES[user.role]?.home ?? '/'
  const allowed = intended ? canAccess(intended, user.role) : true

  return (
    <>
      <SplitText text="You are already *in*." as="h1" inView={false} className="mt-9 text-h2" />
      <p className="mt-4 text-[0.9375rem] text-muted">
        Signed in as {user.name}, {ROLES[user.role]?.label.toLowerCase()}.
        {allowed
          ? ''
          : ' That account cannot open the page you were heading to, so sign in with a different one.'}
      </p>
      <div className="mt-9 grid gap-3">
        <Button
          to={intended && allowed ? intended : home}
          size="lg"
          variant="accent"
          icon="arrow"
        >
          {intended && allowed ? 'Continue' : 'Go to ' + DESTINATION[user.role]}
        </Button>
        <Button size="lg" variant="outline" onClick={onSwitch}>
          Sign in with a different account
        </Button>
      </div>
    </>
  )
}

export default function Login({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const { user, signIn, signOut } = useAuth()

  // The page that bounced the visitor here, if any. The sign-in pages are
  // never a destination in their own right.
  const from = location.state?.from
  const intended = from && !from.startsWith('/login') && !from.startsWith('/register') ? from : null

  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    password: '',
    role: (intended && roleForPath(intended)) || 'customer',
  }))
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Staff on the roster sign in with the role on their record, the way the
  // real backend will. Any other address keeps the selected role.
  const employee = isRegister ? null : findEmployeeByEmail(form.email)
  const demoRole = isRegister ? null : demoRoleFor(form.email)
  const role = isRegister ? 'customer' : employee ? employee.role : form.role

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined, form: undefined }))
  }

  /**
   * A demo account card fills in its own email and password, so tapping one
   * and pressing Sign in just works. Previously the cards only chose a role,
   * and signing in still failed on the empty fields. An address the visitor
   * typed themselves is kept, and only the role changes.
   */
  const pickAccount = (roleId) => {
    setForm((f) => {
      const ownAddress = f.email.trim() && !demoRoleFor(f.email)
      return ownAddress
        ? { ...f, role: roleId }
        : { ...f, role: roleId, email: DEMO_ACCOUNTS[roleId].email, password: DEMO_PASSWORD }
    })
    setErrors({})
  }

  const submit = async (event) => {
    event.preventDefault()
    const email = form.email.trim()
    const next = {}
    if (isRegister && !form.name.trim()) next.name = 'Tell us what to call you.'
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = 'Enter a valid email address.'
    if (form.password.length < 8) next.password = 'Use at least eight characters.'
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    setErrors({})
    setBusy(true)
    try {
      const payload = { ...form, email, role }
      const result = isRegister ? await api.register(payload) : await api.login(payload)
      signIn(result.user)
      const home = ROLES[result.user.role]?.home ?? '/'
      // Return people to the page that bounced them only when their role can
      // open it; otherwise they would land on an access-denied screen.
      const destination = intended && canAccess(intended, result.user.role) ? intended : home
      navigate(destination, { replace: true })
    } catch (e) {
      setErrors({ form: e.message })
      setBusy(false)
    }
  }

  // Without the demo cards, the page still says where signing in leads.
  const destinationHint =
    intended === '/checkout'
      ? 'Sign in or create an account to place your order. Your cart is saved.'
      : intended
        ? 'Sign in to continue to ' + (DESTINATION[roleForPath(intended)] ?? 'that page') + '.'
        : null

  const labelFor = (id) => ROLE_OPTIONS.find((o) => o.id === id)?.label.toLowerCase()

  const accountHint = demoRole
    ? 'Demo ' + labelFor(demoRole) + ' account filled in. Press Sign in.'
    : employee
      ? employee.active
        ? 'Role comes from the staff roster for ' + employee.name + '.'
        : employee.name + ' is suspended on the staff roster.'
      : form.email.trim()
        ? USE_MOCK
          ? 'Your own address signs in with the selected role.'
          : 'Signs in with the role on your account.'
        : intended === '/checkout'
          ? 'Sign in or create an account to place your order. Your cart is saved.'
          : intended
          ? 'Sign in to continue to ' +
            (DESTINATION[roleForPath(intended)] ?? 'that page') +
            '. Tap a demo account to fill it in.'
          : 'Tap a demo account to fill in its email and password.'

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-16 sm:px-12">
        <div className="w-full max-w-sm">
          <Link
            to="/"
            className="text-[1.5rem] font-medium tracking-[-0.04em]"
            aria-label="Hailey's Taste Bakery, home"
          >
            <Wordmark />
          </Link>

          {user && !busy ? (
            <AlreadySignedIn user={user} intended={intended} onSwitch={signOut} />
          ) : (
            <>
              <SplitText
                text={isRegister ? 'Make an *account*.' : 'Welcome *back*.'}
                as="h1"
                inView={false}
                className="mt-9 text-h2"
              />
              <p className="mt-4 text-[0.9375rem] text-muted">
                {isRegister
                  ? 'Customer accounts save your details and order history. Staff accounts are added by a manager.'
                  : 'Sign in to see your orders, or open the console for your role.'}
              </p>

              <form onSubmit={submit} className="mt-8 grid gap-5" noValidate>
                {!isRegister && !SHOW_DEMO && destinationHint ? (
                  <p className="rounded-xl border border-line bg-paper px-4 py-3 text-[0.875rem]" role="status">
                    {destinationHint}
                  </p>
                ) : null}

                {!isRegister && SHOW_DEMO ? (
                  <fieldset>
                    <legend className="eyebrow text-muted">Demo accounts</legend>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {ROLE_OPTIONS.map((option) => {
                        const selected = role === option.id
                        const locked = Boolean(employee) && !demoRole && !selected
                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={locked}
                            onClick={() => pickAccount(option.id)}
                            aria-pressed={selected}
                            className={cn(
                              'flex min-w-0 items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-300 active:scale-[0.98]',
                              selected
                                ? 'border-ink bg-ink text-paper'
                                : 'border-line hover:border-ink/40',
                              locked && 'cursor-not-allowed opacity-40 hover:border-line',
                            )}
                          >
                            <Icon name={option.icon} className="mt-0.5 h-4 w-4 shrink-0" />
                            <span className="min-w-0">
                              <span className="block text-[0.875rem] font-medium">
                                {option.label}
                              </span>
                              <span
                                className={cn(
                                  'mt-0.5 block truncate text-[0.75rem]',
                                  selected ? 'text-paper/60' : 'text-muted',
                                )}
                              >
                                {/* The holder's name fits a phone-width card; the full
                                    address appears in the email field once tapped. */}
                                {DEMO_ACCOUNTS[option.id].name}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    <p className="mt-2.5 text-[0.8125rem] text-muted" aria-live="polite">
                      {accountHint}
                    </p>
                  </fieldset>
                ) : null}

                {isRegister ? (
                  <Field
                    label="Name"
                    value={form.name}
                    onChange={set('name')}
                    error={errors.name}
                    autoComplete="name"
                    placeholder="Marve Cepedoza"
                  />
                ) : null}
                <Field
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                  error={errors.email}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
                <Field
                  label="Password"
                  type="password"
                  value={form.password}
                  onChange={set('password')}
                  error={errors.password}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder="At least 8 characters"
                />

                {errors.form ? (
                  <p className="text-[0.875rem] text-accent" role="alert">
                    {errors.form}
                  </p>
                ) : null}

                <Button type="submit" size="lg" variant="accent" disabled={busy} className="mt-1">
                  {busy ? 'One moment' : isRegister ? 'Create account' : 'Sign in'}
                </Button>
              </form>

              <p className="mt-8 text-[0.9375rem] text-muted">
                {isRegister ? 'Already have an account? ' : 'New here? '}
                <Link
                  to={isRegister ? '/login' : '/register'}
                  state={intended ? { from: intended } : undefined}
                  className="font-medium text-ink underline underline-offset-4 hover:text-accent"
                >
                  {isRegister ? 'Sign in' : 'Create an account'}
                </Link>
              </p>

              <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted">
                {(USE_MOCK ? 'Demo mode. Nothing is sent to a server. ' : '') +
                  (isRegister
                    ? 'Your password is stored hashed and never shown to staff.'
                    : SHOW_DEMO
                      ? 'Every demo account uses the password ' + DEMO_PASSWORD + '.'
                      : 'Staff accounts are created by a manager. Forgot your password? Ask the shop to reset it.')}
              </p>
            </>
          )}
        </div>
      </div>

      <OvenPanel />
    </div>
  )
}
