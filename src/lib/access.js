/**
 * Who may open which part of the app.
 *
 * The router guards and the sign-in redirect both read this, so they cannot
 * drift apart. The sign-in page used to send people back to whatever page
 * bounced them without asking whether their role could open it, which
 * dropped a customer who had followed a dashboard link straight onto an
 * access-denied screen.
 */
export const ACCESS = {
  customer: ['customer'],
  pos: ['cashier', 'manager'],
  staff: ['staff', 'manager'],
  admin: ['manager'],
  // Order pages show a name, phone and address, so they need an account:
  // the customer who placed the order, or the shop's staff.
  signedIn: ['customer', 'cashier', 'staff', 'manager'],
}

const RULES = [
  { prefix: '/admin', allow: ACCESS.admin },
  { prefix: '/pos', allow: ACCESS.pos },
  { prefix: '/staff', allow: ACCESS.staff },
  { prefix: '/home', allow: ACCESS.customer },
  // Ordering needs a customer account; browsing and the cart do not.
  { prefix: '/checkout', allow: ACCESS.customer },
  { prefix: '/orders', allow: ACCESS.signedIn },
]

function ruleFor(path) {
  return RULES.find((rule) => path === rule.prefix || path.startsWith(rule.prefix + '/'))
}

/** Pages without a rule are public. */
export function canAccess(path, role) {
  const rule = ruleFor(path)
  return rule ? rule.allow.includes(role) : true
}

/** The role a protected page is built for, used to preselect it at sign-in. */
export function roleForPath(path) {
  return ruleFor(path)?.allow[0] ?? null
}
