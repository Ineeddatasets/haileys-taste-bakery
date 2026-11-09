/**
 * An in-browser stand-in for the FastAPI backend, used when VITE_USE_MOCK is
 * "true". Every method returns the same shape as the real endpoint, and the
 * rules that matter (prices, stock, order schedules, roles) are applied here
 * rather than trusted from the page, so the demo behaves like the real thing.
 */
import { ApiError, getToken, setToken } from '../client'
import { PRODUCTS, CATEGORIES, JOURNAL } from './products'
import {
  EMPLOYEES,
  INVENTORY,
  KPIS,
  PREP_QUEUE,
  SALES_BY_DAY,
  TOP_PRODUCTS,
  VAT_RATE,
  CATEGORY_KEYS,
  CATEGORY_LABELS,
  DEMO_PASSWORD,
  stockStatus,
} from './ops'
import { sizeUnits } from '../../lib/units'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = (value) => JSON.parse(JSON.stringify(value))

// Staff can only schedule a pickup or delivery inside opening hours.
const OPENS = '06:00'
const CLOSES = '18:00'
const DELIVERY_FEE = 8000
const FREE_DELIVERY_OVER = 100000
const PAYMENT_LABELS = { card: 'Card', gcash: 'GCash', counter: 'Pay at counter', cash: 'Cash' }

const STAGES = {
  received: ['Order received', 'We have your order and payment is confirmed.'],
  baking: ['In the oven', 'Your items joined the next bake.'],
  ready: ['Ready', 'Boxed and waiting at the counter.'],
  transit: ['Out for delivery', 'On its way to your address.'],
  complete: ['Complete', 'Picked up. Enjoy it while it is warm.'],
  cancelled: ['Cancelled', 'This order was cancelled and any payment is refunded.'],
}

/* State ---------------------------------------------------------------- */

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* private mode */
  }
}

const par = Object.fromEntries(INVENTORY.map((row) => [row.id, row.par]))
const products = clone(PRODUCTS).map((p) => ({
  ...p,
  par: par[p.id] ?? 45,
  unit: p.category === 'drink' ? 'cups' : 'pcs',
  active: true,
  updatedAt: new Date().toISOString(),
  sizes: p.sizes.map((s) => ({ ...s, units: sizeUnits(s) })),
}))
const onMenu = () => products.filter((p) => p.active)
const sales = []
const ingredients = [
  ['Bread flour', 'kg', 42, 75], ['Rye flour', 'kg', 11, 20], ['Cultured butter', 'kg', 9, 25],
  ['Sugar', 'kg', 30, 40], ['Eggs', 'pcs', 180, 360], ['Fresh milk', 'L', 14, 30],
  ['Ube halaya', 'kg', 3, 8], ['Barako beans', 'kg', 6, 10], ['Dark chocolate', 'kg', 7, 12],
  ['Sea salt', 'kg', 4, 5], ['Calamansi', 'kg', 2.5, 4],
].map(([name, unit, onHand, parLevel], i) => ({ id: i + 1, name, unit, onHand, par: parLevel }))
const ingredientRow = (i) => ({ ...i, status: stockStatus(i) })
const employees = clone(EMPLOYEES).map((e) => ({ ...e, since: e.since + 'T08:00:00' }))
let orders = read('htb.mock.orders.v2', null) ?? seedQueue()

function seedQueue() {
  // Orders already in the oven or ready have a time; new ones wait for staff.
  return PREP_QUEUE.map((ticket, index) => ({
    id: ticket.id,
    status: ticket.status,
    account: ticket.customer === 'Elena Roxas' ? 'elena.roxas@example.com' : null,
    customer: { name: ticket.customer, email: 'orders@example.com', phone: '09170000000' },
    fulfilment: ticket.fulfilment,
    slotDate: ticket.status === 'received' ? '' : todayIso(1),
    slotTime: ticket.status === 'received' ? '' : ['09:00', '10:30', '13:00', '15:00', '16:30'][index],
    address: ticket.fulfilment === 'delivery' ? '22 Rizal Avenue, Poblacion' : '',
    notes: '',
    payment: 'gcash',
    placedAt: new Date(Date.now() - (90 - index * 15) * 60000).toISOString(),
    items: ticket.items.map((item) => {
      const product = products.find((p) => p.name === item.name)
      return {
        productId: product.id, sizeId: product.sizes[0].id, sizeLabel: product.sizes[0].label,
        name: product.name, unitPrice: product.price, qty: item.qty, units: 1,
      }
    }),
  }))
}

function saveOrders() {
  write('htb.mock.orders.v2', orders)
}

function me() {
  const user = read('htb.user', null)
  return getToken() && user ? user : null
}

function requireRole(...roles) {
  const user = me()
  if (!user) throw new ApiError('Sign in to continue.', 401)
  if (!roles.includes(user.role)) throw new ApiError('Your role cannot do that.', 403)
  return user
}

/* Time and schedules ---------------------------------------------------- */

const clockMinutes = (text) => {
  const [h, m] = text.split(':').map(Number)
  return h * 60 + m
}

function clockLabel(text) {
  const minutes = clockMinutes(text)
  const h = Math.floor(minutes / 60)
  return (h % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM')
}

function todayIso(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('en-CA')
}

/** 'Today, 9:30 AM', 'Tomorrow, 9:30 AM' or 'Thu, Nov 12, 9:30 AM'; null until scheduled. */
function slotLabel(order) {
  if (!order.slotDate || !order.slotTime) return null
  const time = clockLabel(order.slotTime)
  if (order.slotDate === todayIso()) return 'Today, ' + time
  if (order.slotDate === todayIso(1)) return 'Tomorrow, ' + time
  const d = new Date(order.slotDate + 'T00:00:00')
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + time
}

/* Serialisers ----------------------------------------------------------- */

function flowFor(order) {
  if (order.status === 'cancelled') return ['received', 'cancelled']
  return order.fulfilment === 'delivery'
    ? ['received', 'baking', 'ready', 'transit', 'complete']
    : ['received', 'baking', 'ready', 'complete']
}

function orderOut(order) {
  const flow = flowFor(order)
  return {
    id: order.id,
    status: order.status,
    customer: order.customer,
    fulfilment: order.fulfilment,
    slot: slotLabel(order),
    slotDate: order.slotDate || null,
    slotTime: order.slotTime || null,
    address: order.address,
    notes: order.notes,
    payment: PAYMENT_LABELS[order.payment] ?? order.payment,
    subtotal: order.items.reduce((s, i) => s + i.unitPrice * i.qty, 0),
    delivery: order.delivery ?? 0,
    total: order.items.reduce((s, i) => s + i.unitPrice * i.qty, 0) + (order.delivery ?? 0),
    placedAt: order.placedAt,
    items: order.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)
      return {
        ...item,
        slug: product?.slug, shape: product?.shape, palette: product?.palette, photo: product?.photo,
      }
    }),
    stages: flow.map((id) => ({ id, label: STAGES[id][0], blurb: STAGES[id][1] })),
    stageIndex: flow.indexOf(order.status),
  }
}

function inventoryRow(p) {
  return {
    id: p.id, name: p.name, slug: p.slug, category: p.category, shape: p.shape,
    palette: p.palette, photo: p.photo, onHand: p.stock, par: p.par, unit: p.unit,
    status: stockStatus({ onHand: p.stock, par: p.par }), updatedAt: p.updatedAt,
  }
}

function findProduct(id) {
  const product = products.find((p) => p.id === id)
  if (!product) throw new ApiError('Some items are no longer on the menu.', 422)
  if (!product.active) throw new ApiError(product.name + ' is not available today.', 422)
  return product
}

function move(product, change) {
  if (product.stock + change < 0) {
    throw new ApiError('Only ' + product.stock + ' ' + product.name + ' left today.', 409)
  }
  product.stock += change
  product.updatedAt = new Date().toISOString()
}

function reference(prefix) {
  return prefix + '-' + String(100000 + Math.floor(Math.random() * 900000))
}

/* The API --------------------------------------------------------------- */

export const mockApi = {
  categories: () => CATEGORIES,
  journal: () => JOURNAL,

  async listProducts({ category = 'all', query = '', sort = 'featured' } = {}) {
    await wait(160)
    const q = query.trim().toLowerCase()
    const sorters = {
      featured: (a, b) => Number(!!b.featured) - Number(!!a.featured) || a.id - b.id,
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
      name: (a, b) => a.name.localeCompare(b.name),
    }
    return clone(
      onMenu()
        .filter((p) => category === 'all' || p.category === category)
        .filter((p) => !q || p.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) || p.category.includes(q))
        .sort(sorters[sort] ?? sorters.featured),
    )
  },

  async getProduct(slug) {
    await wait(120)
    const product = onMenu().find((p) => p.slug === slug)
    if (!product) throw new ApiError('That item is not on the menu.', 404)
    return clone(product)
  },

  async related(product, count = 3) {
    return clone(
      onMenu().filter((p) => p.category === product.category && p.id !== product.id)
        .concat(onMenu().filter((p) => p.category !== product.category))
        .slice(0, count),
    )
  },

  async createOrder(data) {
    await wait(500)
    const user = me()
    if (!user) throw new ApiError('Sign in to place an order.', 401)
    if (user.role !== 'customer') {
      throw new ApiError('Staff accounts ring up sales at the point of sale.', 403)
    }
    if (data.fulfilment === 'delivery' && data.address.trim().length < 8) {
      throw new ApiError('Give us a full delivery address.', 422)
    }
    const units = {}
    const items = data.items.map((line) => {
      const product = findProduct(line.productId)
      const size = product.sizes.find((s) => s.id === line.sizeId)
      if (!size) throw new ApiError(product.name + ' does not come in that size.', 422)
      units[product.id] = (units[product.id] ?? 0) + size.units * line.qty
      return {
        productId: product.id, sizeId: size.id, sizeLabel: size.label, name: product.name,
        unitPrice: product.price + size.delta, qty: line.qty, units: size.units,
      }
    })
    for (const [id, needed] of Object.entries(units)) {
      const product = findProduct(Number(id))
      if (needed > product.stock) {
        throw new ApiError('Only ' + product.stock + ' ' + product.name + ' left today.', 409)
      }
    }
    Object.entries(units).forEach(([id, needed]) => move(findProduct(Number(id)), -needed))
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0)
    const order = {
      id: reference('HTB'),
      status: 'received',
      account: user?.email.toLowerCase() ?? null,
      customer: { ...data.customer },
      fulfilment: data.fulfilment,
      // Staff set the time once they have seen the order.
      slotDate: '',
      slotTime: '',
      address: data.fulfilment === 'delivery' ? data.address.trim() : '',
      notes: data.notes ?? '',
      payment: data.payment,
      delivery: data.fulfilment === 'delivery' && subtotal < FREE_DELIVERY_OVER ? DELIVERY_FEE : 0,
      placedAt: new Date().toISOString(),
      items,
    }
    orders = [order, ...orders]
    saveOrders()
    return orderOut(order)
  },

  async getOrder(ref) {
    await wait(150)
    const user = me()
    if (!user) throw new ApiError('Sign in to see this order.', 401)
    const order = orders.find((o) => o.id === String(ref).trim().toUpperCase())
    // Another customer's order looks the same as one that does not exist.
    if (!order || (user.role === 'customer' && order.account !== user.email.toLowerCase())) {
      throw new ApiError('We could not find that order reference.', 404)
    }
    return orderOut(order)
  },

  async listOrders({ guestRefs = [] } = {}) {
    await wait(150)
    const user = me()
    const mine = user
      ? orders.filter((o) => o.account === user.email.toLowerCase())
      : orders.filter((o) => guestRefs.includes(o.id))
    return mine.map(orderOut)
  },

  async cancelOrder(ref) {
    const user = requireRole('customer')
    const order = orders.find((o) => o.id === ref)
    if (!order || order.account !== user.email.toLowerCase()) {
      throw new ApiError('We could not find that order reference.', 404)
    }
    if (order.status !== 'received') {
      throw new ApiError('This order is already being baked. Call the shop to change it.', 409)
    }
    order.items.forEach((i) => move(findProduct(i.productId), i.units * i.qty))
    order.status = 'cancelled'
    saveOrders()
    return orderOut(order)
  },

  async login({ email, password, role = 'customer' }) {
    await wait(400)
    const address = email.trim().toLowerCase()
    const employee = employees.find((e) => e.email === address)
    if (employee && password !== DEMO_PASSWORD) {
      throw new ApiError('That email and password do not match.', 401)
    }
    if (employee && !employee.active) {
      throw new ApiError('This account is suspended. Ask a manager to restore access.', 403)
    }
    setToken('mock.' + Date.now())
    const name = employee
      ? employee.name
      : address.split('@')[0].split(/[._-]+/).filter(Boolean)
          .map((part) => part[0].toUpperCase() + part.slice(1)).join(' ')
    return { user: { email: address, name, role: employee ? employee.role : role } }
  },

  async register({ name, email }) {
    await wait(500)
    setToken('mock.' + Date.now())
    return { user: { email: email.trim().toLowerCase(), name: name.trim(), role: 'customer' } }
  },

  async me() {
    const user = me()
    if (!user) throw new ApiError('Sign in to continue.', 401)
    return clone(user)
  },

  async logout() {
    setToken(null)
  },

  /* Staff ------------------------------------------------------------- */

  async orderQueue() {
    requireRole('staff', 'manager')
    await wait(150)
    return orders
      .filter((o) => ['received', 'baking', 'ready', 'transit', 'complete'].includes(o.status))
      .sort((a, b) => a.placedAt.localeCompare(b.placedAt))
      .map(orderOut)
  },

  async scheduleOrder(ref, { date, time }) {
    requireRole('staff', 'manager')
    await wait(200)
    const order = orders.find((o) => o.id === ref)
    if (!order) throw new ApiError('We could not find that order reference.', 404)
    if (['complete', 'cancelled'].includes(order.status)) {
      throw new ApiError('This order is already ' + order.status + ' and cannot be scheduled.', 409)
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? '') || !date) {
      throw new ApiError('Choose a date and a time.', 422)
    }
    const minutes = clockMinutes(time)
    if (minutes < clockMinutes(OPENS) || minutes > clockMinutes(CLOSES)) {
      throw new ApiError(
        'Pick a time between ' + clockLabel(OPENS) + ' and ' + clockLabel(CLOSES) +
          ', when the shop is open.', 422)
    }
    if (new Date(date + 'T' + time + ':00') <= new Date()) {
      throw new ApiError('That time has already passed.', 422)
    }
    if (date > todayIso(30)) throw new ApiError('Schedule within the next 30 days.', 422)
    order.slotDate = date
    order.slotTime = time
    saveOrders()
    return orderOut(order)
  },

  async setOrderStatus(ref, status) {
    requireRole('staff', 'manager')
    const order = orders.find((o) => o.id === ref)
    if (!order) throw new ApiError('We could not find that order reference.', 404)
    const flow = flowFor(order)
    if (Math.abs(flow.indexOf(status) - flow.indexOf(order.status)) !== 1) {
      throw new ApiError('Orders move one step at a time.', 409)
    }
    order.status = status
    saveOrders()
    return orderOut(order)
  },

  async createSale({ items, discountPct = 0, method, tendered = 0 }) {
    const cashier = requireRole('cashier', 'manager')
    if (![0, 5, 10, 20].includes(discountPct)) {
      throw new ApiError('The till offers 5%, 10% or 20% off, or none.', 422)
    }
    await wait(300)
    const qty = {}
    items.forEach((line) => { qty[line.productId] = (qty[line.productId] ?? 0) + line.qty })
    const lines = Object.entries(qty).map(([id, count]) => ({ product: findProduct(Number(id)), count }))
    lines.forEach(({ product, count }) => {
      if (count > product.stock) {
        throw new ApiError('Only ' + product.stock + ' ' + product.name + ' left on the shelf.', 409)
      }
    })
    const gross = lines.reduce((s, l) => s + l.product.price * l.count, 0)
    const discount = Math.round((gross * discountPct) / 100)
    const total = gross - discount
    const net = Math.round(total / (1 + VAT_RATE))
    if (method === 'cash' && tendered < total) throw new ApiError('Cash tendered is short.', 422)
    const paid = method === 'cash' ? tendered : total
    lines.forEach(({ product, count }) => move(product, -count))
    const sale = {
      reference: reference('RCPT'),
      channel: 'counter',
      method: PAYMENT_LABELS[method],
      gross, discount, net, vat: total - net, total,
      tendered: paid, change: paid - total,
      cashier: cashier.name,
      createdAt: new Date().toISOString(),
      items: lines.map(({ product, count }) => ({
        productId: product.id, name: product.name, unitPrice: product.price, qty: count,
      })),
    }
    sales.unshift(sale)
    return clone(sale)
  },

  async sales(limit = 30) {
    requireRole('cashier', 'manager')
    await wait(150)
    return clone(sales.slice(0, limit))
  },

  async inventory() {
    requireRole('staff', 'manager')
    await wait(150)
    return onMenu().map(inventoryRow)
  },

  async adjustStock(id, change) {
    requireRole('staff', 'manager')
    const product = findProduct(id)
    if (product.stock + change < 0) throw new ApiError('Stock cannot go below zero.', 409)
    move(product, change)
    return inventoryRow(product)
  },

  async restock(id) {
    requireRole('staff', 'manager')
    const product = findProduct(id)
    if (product.stock < product.par) move(product, product.par - product.stock)
    return inventoryRow(product)
  },

  async ingredients() {
    requireRole('staff', 'manager')
    await wait(120)
    return ingredients.map(ingredientRow)
  },

  async adjustIngredient(id, change) {
    requireRole('staff', 'manager')
    const item = ingredients.find((i) => i.id === id)
    if (!item) throw new ApiError('No such ingredient.', 404)
    if (item.onHand + change < 0) throw new ApiError('Stock cannot go below zero.', 409)
    item.onHand = Math.round((item.onHand + change) * 1000) / 1000
    return ingredientRow(item)
  },

  async manageProducts() {
    requireRole('manager')
    await wait(150)
    return clone(products)
  },

  async updateProduct(id, patch) {
    requireRole('manager')
    const product = products.find((p) => p.id === id)
    if (!product) throw new ApiError('No such product.', 404)
    Object.assign(product, patch)
    return clone(product)
  },

  async notifications() {
    requireRole('manager')
    await wait(120)
    return []
  },

  async dashboard(days = 14) {
    requireRole('manager')
    await wait(200)
    const today = SALES_BY_DAY[SALES_BY_DAY.length - 1]
    return {
      asOf: new Date().toISOString(),
      kpis: KPIS,
      salesByDay: SALES_BY_DAY.slice(-days).map(({ date, total, split }) => ({ date, total, split })),
      topProducts: TOP_PRODUCTS.slice(0, 6),
      inventory: products.map((p) => ({ ...inventoryRow(p) })),
      openOrders: orders
        .filter((o) => ['received', 'baking', 'ready', 'transit'].includes(o.status))
        .map((o) => ({ id: o.id, customer: o.customer.name, slot: slotLabel(o),
          slotDate: o.slotDate || null, slotTime: o.slotTime || null,
          fulfilment: o.fulfilment, status: o.status })),
      today: today.date,
    }
  },

  async report(kind, days = 14) {
    requireRole('manager')
    await wait(150)
    if (kind === 'sales') {
      const rows = SALES_BY_DAY.slice(-days)
      return {
        title: 'Sales, last ' + days + ' days',
        head: ['Date', ...CATEGORY_KEYS.map((k) => CATEGORY_LABELS[k]), 'Total'],
        numeric: [false, ...CATEGORY_KEYS.map(() => true), true],
        money: [false, ...CATEGORY_KEYS.map(() => true), true],
        rows: rows.map((r) => [r.date, ...CATEGORY_KEYS.map((k) => r.split[k]), r.total]),
        total: rows.reduce((s, r) => s + r.total, 0),
      }
    }
    if (kind === 'products') {
      return {
        title: 'Products, last ' + days + ' days',
        head: ['Item', 'Category', 'Units', 'Revenue'],
        numeric: [false, false, true, true],
        money: [false, false, false, true],
        rows: TOP_PRODUCTS.map((p) => [p.name, CATEGORY_LABELS[p.category], p.units, p.revenue]),
        total: TOP_PRODUCTS.reduce((s, p) => s + p.revenue, 0),
      }
    }
    if (kind === 'customers') {
      const since = Date.now() - days * 86400000
      const per = {}
      orders
        .filter((o) => o.status !== 'cancelled' && new Date(o.placedAt).getTime() >= since)
        .forEach((o) => {
          const key = o.customer.email
          const row = (per[key] ??= { ...o.customer, orders: 0, spent: 0, last: o.placedAt })
          row.orders += 1
          row.spent += orderOut(o).total
          if (o.placedAt > row.last) row.last = o.placedAt
        })
      const rows = Object.values(per)
        .sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name))
        .map((c) => [c.name, c.email, c.phone, c.orders, c.last.slice(0, 10), c.spent])
      return {
        title: 'Customers, last ' + days + ' days',
        head: ['Customer', 'Email', 'Phone', 'Orders', 'Last order', 'Spent'],
        numeric: [false, false, false, true, false, true],
        money: [false, false, false, false, false, true],
        rows,
        total: rows.reduce((s, r) => s + r[5], 0),
      }
    }
    const labels = { good: 'In stock', low: 'Running low', critical: 'Reorder now' }
    return {
      title: 'Inventory',
      head: ['Item', 'Category', 'On hand', 'Par', 'Status'],
      numeric: [false, false, true, true, false],
      money: [false, false, false, false, false],
      rows: products.map((p) => {
        const row = inventoryRow(p)
        return [p.name, CATEGORY_LABELS[p.category], row.onHand, row.par, labels[row.status]]
      }),
      total: null,
    }
  },

  async exportReport(kind, format, days = 14) {
    if (format !== 'csv') {
      throw new ApiError('Excel and PDF exports are generated by the backend. Run the API to use them.', 501)
    }
    const table = await mockApi.report(kind, days)
    const cell = (value, money) => (money && typeof value === 'number' ? (value / 100).toFixed(2) : value)
    const csv = [table.head, ...table.rows.map((r) => r.map((v, i) => cell(v, table.money[i])))]
      .map((row) => row.map((v) => {
        const text = String(v ?? '')
        return /[",\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
      }).join(','))
      .join('\n')
    const filename = 'haileys-' + kind + '.csv'
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return filename
  },

  async employees() {
    requireRole('manager')
    await wait(150)
    return clone(employees)
  },

  async hire(data) {
    requireRole('manager')
    const email = data.email.trim().toLowerCase()
    if (employees.some((e) => e.email === email)) {
      throw new ApiError('Someone already uses that email.', 409)
    }
    const person = {
      id: Math.max(0, ...employees.map((e) => e.id)) + 1,
      name: data.name.trim(), email, role: data.role, shift: data.shift,
      since: new Date().toISOString(), active: true,
    }
    employees.push(person)
    return clone(person)
  },

  async updateEmployee(id, patch) {
    const manager = requireRole('manager')
    const person = employees.find((e) => e.id === id)
    if (!person) throw new ApiError('No such employee.', 404)
    if (person.email === manager.email && (patch.active === false ||
        (patch.role && patch.role !== 'manager'))) {
      throw new ApiError('You cannot suspend or demote your own account.', 409)
    }
    Object.assign(person, patch)
    return clone(person)
  },
}
