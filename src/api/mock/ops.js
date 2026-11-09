import { PRODUCTS } from './products'

/**
 * Operational stand-ins for the cashier, store staff and manager views:
 * the sales, inventory, orders and users tables in the architecture
 * diagram. Numbers are generated from a fixed seed so every reload shows
 * the same figures and screenshots stay comparable.
 */

export const ROLES = {
  customer: { id: 'customer', label: 'Customer', home: '/home' },
  cashier: { id: 'cashier', label: 'Cashier', home: '/pos' },
  staff: { id: 'staff', label: 'Store staff', home: '/staff' },
  manager: { id: 'manager', label: 'Manager', home: '/admin' },
}

export const STAFF_ROLES = ['cashier', 'staff', 'manager']

/* Deterministic pseudo-random, so the dashboard never reshuffles. */
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export const CATEGORY_KEYS = ['bread', 'pastry', 'cake', 'cookie', 'drink']

export const CATEGORY_LABELS = {
  bread: 'Bread',
  pastry: 'Pastry',
  cake: 'Cakes',
  cookie: 'Cookies',
  drink: 'Drinks',
}

/** Fourteen days of revenue, split by category. Values are centavos. */
export const SALES_BY_DAY = (() => {
  const rand = seeded(20260910)
  const days = []
  for (let i = 13; i >= 0; i -= 1) {
    const date = new Date(2026, 8, 10 - i)
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const base = weekend ? 5400 : 3600
    const split = {}
    let total = 0
    CATEGORY_KEYS.forEach((key, k) => {
      const weight = [1.35, 1.6, 0.85, 0.7, 0.5][k]
      const value = Math.round((base * weight * (0.78 + rand() * 0.44)) / 10) * 1000
      split[key] = value
      total += value
    })
    days.push({ date: date.toISOString().slice(0, 10), total, split })
  }
  return days
})()

export const TODAY = SALES_BY_DAY[SALES_BY_DAY.length - 1]
const YESTERDAY = SALES_BY_DAY[SALES_BY_DAY.length - 2]

export const KPIS = (() => {
  const transactions = 148
  const prevTransactions = 139
  const itemsSold = 412
  return {
    revenue: { value: TODAY.total, prev: YESTERDAY.total },
    transactions: { value: transactions, prev: prevTransactions },
    basket: {
      value: Math.round(TODAY.total / transactions),
      prev: Math.round(YESTERDAY.total / prevTransactions),
    },
    items: { value: itemsSold, prev: 389 },
  }
})()

/** Units sold in the last seven days, highest first. */
export const TOP_PRODUCTS = (() => {
  const rand = seeded(778811)
  return PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category,
    shape: p.shape,
    palette: p.palette,
    photo: p.photo,
    units: Math.round(40 + rand() * 260),
    revenue: 0,
  }))
    .map((p) => {
      const product = PRODUCTS.find((x) => x.id === p.id)
      return { ...p, revenue: p.units * product.price }
    })
    .sort((a, b) => b.units - a.units)
})()

/** Inventory rows: on-hand against the par level we want to open with. */
export const INVENTORY = PRODUCTS.map((p) => {
  const par = p.category === 'cake' ? 10 : p.category === 'drink' ? 60 : 45
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category,
    shape: p.shape,
    palette: p.palette,
    photo: p.photo,
    onHand: p.stock,
    par,
    unit: p.category === 'drink' ? 'cups' : 'pcs',
    updatedAt: '2026-09-10T05:40:00',
  }
})

export function stockStatus(row) {
  const ratio = row.onHand / row.par
  if (ratio <= 0.2) return 'critical'
  if (ratio <= 0.5) return 'low'
  return 'good'
}

export const STATUS_META = {
  good: { label: 'In stock', tone: 'good' },
  low: { label: 'Running low', tone: 'warning' },
  critical: { label: 'Reorder now', tone: 'critical' },
}

/** The prep queue store staff work from. */
export const PREP_QUEUE = [
  {
    id: 'HTB-448120', placedAt: '2026-09-10T06:12:00', slot: '7:00 AM', fulfilment: 'pickup',
    customer: 'Elena Roxas', status: 'received',
    items: [
      { name: 'Dawn Croissant', qty: 4, shape: 'croissant', palette: 'butter' , photo: 'photo-1623334044303-241021148842' },
      { name: 'Barako Cold Brew', qty: 2, shape: 'eclair', palette: 'choco' , photo: 'photo-1517701550927-30cf4ba1dba5' },
    ],
  },
  {
    id: 'HTB-448121', placedAt: '2026-09-10T06:31:00', slot: '9:00 AM', fulfilment: 'delivery',
    customer: 'Tomas Alvarez', status: 'baking',
    items: [
      { name: 'Country Sourdough', qty: 2, shape: 'boule', palette: 'rye' , photo: 'photo-1549413468-cd78edb7e75c' },
      { name: 'Milk Pan Loaf', qty: 1, shape: 'loaf', palette: 'cream' , photo: 'photo-1598373182133-52452f7691ef' },
      { name: 'Honey Oat Scone', qty: 4, shape: 'cookie', palette: 'cream' , photo: 'photo-1763390896467-1ca4a95c6261' },
    ],
  },
  {
    id: 'HTB-448122', placedAt: '2026-09-10T06:48:00', slot: '9:00 AM', fulfilment: 'pickup',
    customer: 'Marisol Cruz', status: 'baking',
    items: [{ name: 'Ube Crown Cake', qty: 1, shape: 'cake', palette: 'ube' , photo: 'photo-1640839954789-ca0049648b18' }],
  },
  {
    id: 'HTB-448123', placedAt: '2026-09-10T07:02:00', slot: '11:00 AM', fulfilment: 'pickup',
    customer: 'Jun Bautista', status: 'received',
    items: [
      { name: 'Chocolate Eclair', qty: 4, shape: 'eclair', palette: 'choco' , photo: 'photo-1670842587191-ed85f53670c9' },
      { name: 'Calamansi Macaron', qty: 9, shape: 'macaron', palette: 'citrus' , photo: 'photo-1558024920-b41e1887dc32' },
    ],
  },
  {
    id: 'HTB-448124', placedAt: '2026-09-10T07:20:00', slot: '11:00 AM', fulfilment: 'delivery',
    customer: 'Andrea Lim', status: 'ready',
    items: [
      { name: 'Strawberry Shortcake', qty: 1, shape: 'cake', palette: 'berry' , photo: 'photo-1602663491496-73f07481dbea' },
      { name: 'Dark Rye Cookie', qty: 6, shape: 'cookie', palette: 'choco' , photo: 'photo-1499636136210-6f4ee915583e' },
    ],
  },
]

export const PREP_STAGES = ['received', 'baking', 'ready', 'complete']

export const PREP_STAGE_LABELS = {
  received: 'Received',
  baking: 'In the oven',
  ready: 'Ready',
  complete: 'Handed over',
}

/** Employees, for the manager's "Manage Employees" box. */
export const EMPLOYEES = [
  { id: 1, name: 'Hailey Marquez', role: 'manager', email: 'hailey@haileystaste.ph', shift: 'Open', since: '2019-03-04', active: true },
  { id: 2, name: 'Rico Delgado', role: 'cashier', email: 'rico@haileystaste.ph', shift: 'Open', since: '2022-07-18', active: true },
  { id: 3, name: 'Mira Santos', role: 'cashier', email: 'mira@haileystaste.ph', shift: 'Close', since: '2023-01-09', active: true },
  { id: 4, name: 'Paolo Fajardo', role: 'staff', email: 'paolo@haileystaste.ph', shift: 'Bake', since: '2021-11-22', active: true },
  { id: 5, name: 'Bea Ocampo', role: 'staff', email: 'bea@haileystaste.ph', shift: 'Bake', since: '2024-05-06', active: true },
  { id: 6, name: 'Nico Ramos', role: 'staff', email: 'nico@haileystaste.ph', shift: 'Close', since: '2025-02-17', active: false },
]

/** Case-insensitive roster lookup, shared by the sign-in form and the mock login. */
export function findEmployeeByEmail(email) {
  const needle = String(email ?? '').trim().toLowerCase()
  if (!needle) return null
  return EMPLOYEES.find((person) => person.email.toLowerCase() === needle) ?? null
}

/**
 * One sign-in per role for the demo. Tapping a card on the sign-in page fills
 * these in. Staff addresses are real roster entries, so their role still comes
 * from the roster; the customer address is not on it and uses the card's role.
 */
export const DEMO_PASSWORD = 'haileys2026'

export const DEMO_ACCOUNTS = {
  customer: { email: 'elena.roxas@example.com', name: 'Elena Roxas' },
  cashier: { email: 'rico@haileystaste.ph', name: 'Rico Delgado' },
  staff: { email: 'paolo@haileystaste.ph', name: 'Paolo Fajardo' },
  manager: { email: 'hailey@haileystaste.ph', name: 'Hailey Marquez' },
}

export const VAT_RATE = 0.12
