/**
 * Routes on the FastAPI backend, one group per business-logic module in the
 * architecture diagram.
 */
export const ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  products: {
    list: '/products',
    manage: '/products/manage',
    detail: (slug) => '/products/' + slug,
    edit: (id) => '/products/' + id,
  },
  orders: {
    list: '/orders',
    create: '/orders',
    queue: '/orders/queue',
    detail: (reference) => '/orders/' + reference,
  },
  inventory: { list: '/inventory', ingredients: '/inventory/ingredients' },
  sales: { list: '/sales' },
  reports: {
    base: '/reports',
    dashboard: '/reports/dashboard',
    notifications: '/reports/notifications/recent',
  },
  employees: '/employees',
}
