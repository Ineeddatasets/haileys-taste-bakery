import { ENDPOINTS } from './endpoints'
import { ApiError, USE_MOCK, download, getToken, request, setToken } from './client'
import { CATEGORIES, JOURNAL } from './mock/products'
import { mockApi } from './mock/server'

/**
 * Every page talks to the backend through this object. With VITE_USE_MOCK
 * set to "true" the same calls are answered by the in-browser mock server,
 * which returns identical shapes, so no page knows the difference.
 */

const GUEST_ORDERS = 'htb.guestOrders'

/** References of orders a guest placed on this device, newest first. */
function guestRefs() {
  try {
    return JSON.parse(localStorage.getItem(GUEST_ORDERS) || '[]')
  } catch {
    return []
  }
}

function rememberGuestOrder(reference) {
  try {
    const refs = [reference, ...guestRefs().filter((r) => r !== reference)].slice(0, 20)
    localStorage.setItem(GUEST_ORDERS, JSON.stringify(refs))
  } catch {
    /* private mode */
  }
}

/** The checkout form's cart lines, reduced to what the server needs. */
function orderPayload(data) {
  return {
    customer: data.customer,
    fulfilment: data.fulfilment,
    address: data.address ?? '',
    notes: data.notes ?? '',
    payment: data.payment,
    items: data.items.map((line) => ({
      productId: line.productId,
      sizeId: line.sizeId,
      qty: line.qty,
    })),
  }
}

const liveApi = {
  categories: () => CATEGORIES,
  journal: () => JOURNAL,

  listProducts: ({ category = 'all', query = '', sort = 'featured' } = {}, signal) =>
    request(ENDPOINTS.products.list, { params: { category, q: query, sort }, signal }),

  getProduct: (slug) => request(ENDPOINTS.products.detail(slug)),

  async related(product, count = 3) {
    const all = await request(ENDPOINTS.products.list)
    return all
      .filter((p) => p.category === product.category && p.id !== product.id)
      .concat(all.filter((p) => p.category !== product.category))
      .slice(0, count)
  },

  async createOrder(data) {
    const order = await request(ENDPOINTS.orders.create, {
      method: 'POST',
      body: orderPayload(data),
    })
    if (!getToken()) rememberGuestOrder(order.id)
    return order
  },

  getOrder: (reference) => request(ENDPOINTS.orders.detail(encodeURIComponent(reference))),

  /** Signed-in customers get their account's orders; guests get the ones
   *  placed on this device, fetched by reference. */
  async listOrders() {
    if (getToken()) return request(ENDPOINTS.orders.list)
    const found = await Promise.all(
      guestRefs().map((ref) => request(ENDPOINTS.orders.detail(ref)).catch(() => null)),
    )
    return found.filter(Boolean)
  },

  cancelOrder: (reference) =>
    request(ENDPOINTS.orders.detail(reference) + '/cancel', { method: 'POST' }),

  async login({ email, password }) {
    const data = await request(ENDPOINTS.auth.login, {
      method: 'POST',
      body: { email: email.trim(), password },
      auth: false,
    })
    setToken(data.accessToken)
    return { user: data.user }
  },

  async register({ name, email, password }) {
    const data = await request(ENDPOINTS.auth.register, {
      method: 'POST',
      body: { name, email: email.trim(), password },
      auth: false,
    })
    setToken(data.accessToken)
    return { user: data.user }
  },

  /** The signed-in account as the server sees it now, role and all. */
  me: () => request(ENDPOINTS.auth.me),

  async logout() {
    try {
      if (getToken()) await request(ENDPOINTS.auth.logout, { method: 'POST' })
    } catch {
      /* signing out locally is what matters */
    } finally {
      setToken(null)
    }
  },

  // Staff ------------------------------------------------------------------

  orderQueue: () => request(ENDPOINTS.orders.queue),

  /** Staff and managers set when an order will be ready or delivered. */
  scheduleOrder: (reference, { date, time }) =>
    request(ENDPOINTS.orders.detail(reference) + '/schedule', {
      method: 'PATCH',
      body: { date, time },
    }),

  setOrderStatus: (reference, status) =>
    request(ENDPOINTS.orders.detail(reference) + '/status', { method: 'PATCH', body: { status } }),

  createSale: (sale) => request(ENDPOINTS.sales.list, { method: 'POST', body: sale }),

  sales: (limit = 30) => request(ENDPOINTS.sales.list, { params: { limit } }),

  inventory: () => request(ENDPOINTS.inventory.list),

  adjustStock: (id, change) =>
    request(ENDPOINTS.inventory.list + '/' + id + '/adjust', { method: 'POST', body: { change } }),

  restock: (id) => request(ENDPOINTS.inventory.list + '/' + id + '/restock', { method: 'POST' }),

  ingredients: () => request(ENDPOINTS.inventory.ingredients),

  adjustIngredient: (id, change) =>
    request(ENDPOINTS.inventory.ingredients + '/' + id + '/adjust', {
      method: 'POST',
      body: { change },
    }),

  manageProducts: () => request(ENDPOINTS.products.manage),

  updateProduct: (id, patch) =>
    request(ENDPOINTS.products.edit(id), { method: 'PATCH', body: patch }),

  notifications: (limit = 30) =>
    request(ENDPOINTS.reports.notifications, { params: { limit } }),

  dashboard: (days = 14) => request(ENDPOINTS.reports.dashboard, { params: { days } }),

  report: (kind, days = 14) => request(ENDPOINTS.reports.base + '/' + kind, { params: { days } }),

  exportReport: (kind, format, days = 14) =>
    download(ENDPOINTS.reports.base + '/' + kind + '/export', { params: { format, days } }),

  employees: () => request(ENDPOINTS.employees),

  hire: (data) => request(ENDPOINTS.employees, { method: 'POST', body: data }),

  updateEmployee: (id, patch) =>
    request(ENDPOINTS.employees + '/' + id, { method: 'PATCH', body: patch }),
}

export const api = USE_MOCK
  ? { ...mockApi, listOrders: () => mockApi.listOrders({ guestRefs: guestRefs() }),
      createOrder: async (data) => {
        const order = await mockApi.createOrder(orderPayload(data))
        if (!getToken()) rememberGuestOrder(order.id)
        return order
      } }
  : liveApi

export { ApiError, USE_MOCK }
export { SHOW_DEMO } from './client'
