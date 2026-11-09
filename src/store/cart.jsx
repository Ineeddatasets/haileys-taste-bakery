import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { sizeUnits } from '../lib/units'
import { useAuth } from './auth'

const CartContext = createContext(null)
const KEY = 'htb.cart'
const MAX_QTY = 99

function lineKey(item) {
  return item.productId + ':' + item.sizeId
}

/** Shelf units a line takes: a box of 4 held twice is 8. */
function unitsOf(line) {
  return (line.units ?? 1) * line.qty
}

/** Units of one product already in the cart, across all its sizes. */
function heldOf(state, productId, exceptKey) {
  return state
    .filter((l) => l.productId === productId && lineKey(l) !== exceptKey)
    .reduce((sum, l) => sum + unitsOf(l), 0)
}

/**
 * The most of one size the cart may hold, given what is on the shelf. Each
 * line carries the stock count it was added with; when that is unknown (a
 * reorder from history) the server's check at checkout has the final say.
 */
function maxQtyFor(state, line, exceptKey) {
  const stock = line.stock ?? Infinity
  const room = stock - heldOf(state, line.productId, exceptKey)
  return Math.max(0, Math.min(MAX_QTY, Math.floor(room / (line.units ?? 1))))
}

function reducer(state, action) {
  switch (action.type) {
    case 'add': {
      const incoming = { ...action.line, units: action.line.units ?? 1 }
      const key = lineKey(incoming)
      const existing = state.find((l) => lineKey(l) === key)
      // Newer stock information wins over what the line was added with.
      const merged = existing ? { ...existing, stock: incoming.stock ?? existing.stock } : incoming
      const wanted = (existing?.qty ?? 0) + incoming.qty
      const qty = Math.min(wanted, maxQtyFor(state, merged, key))
      if (qty === 0) return state
      if (existing) return state.map((l) => (lineKey(l) === key ? { ...merged, qty } : l))
      return [...state, { ...merged, qty }]
    }
    case 'setQty':
      return state
        .map((l) =>
          lineKey(l) === action.key
            ? { ...l, qty: Math.max(0, Math.min(action.qty, maxQtyFor(state, l, action.key))) }
            : l,
        )
        .filter((l) => l.qty > 0)
    case 'remove':
      return state.filter((l) => lineKey(l) !== action.key)
    case 'clear':
      return []
    default:
      return state
  }
}

function initial() {
  try {
    const raw = localStorage.getItem(KEY)
    const saved = raw ? JSON.parse(raw) : []
    return saved.reduce((state, line) => reducer(state, { type: 'add', line }), [])
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(reducer, undefined, initial)
  const [isOpen, setOpen] = useState(false)
  const { user } = useAuth()

  // A cart belongs to whoever filled it. Signing out, or a different person
  // signing in on the same device, empties it; a guest who signs in keeps
  // what they picked.
  const holder = useRef(user?.email ?? null)
  useEffect(() => {
    const now = user?.email ?? null
    if (holder.current && holder.current !== now) {
      dispatch({ type: 'clear' })
      setOpen(false)
    }
    holder.current = now
  }, [user])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* private mode; cart just will not survive a reload */
    }
  }, [lines])

  const value = useMemo(() => {
    const count = lines.reduce((sum, l) => sum + l.qty, 0)
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0)
    return {
      lines,
      count,
      subtotal,
      isOpen,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      add: (line) => {
        dispatch({ type: 'add', line })
        setOpen(true)
      },
      setQty: (key, qty) => dispatch({ type: 'setQty', key, qty }),
      remove: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
      lineKey,
      /** How many more of this product and size the cart can take. */
      roomFor: (product, size) =>
        maxQtyFor(
          lines,
          { productId: product.id, sizeId: size?.id, stock: product.stock, units: sizeUnits(size) },
          null,
        ),
      /** The highest quantity an existing line may be set to. */
      maxForLine: (line) => maxQtyFor(lines, line, lineKey(line)),
    }
  }, [lines, isOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

/** A cart line for one size of a product, carrying its price and stock. */
export function cartLine(product, size, qty = 1) {
  return {
    productId: product.id,
    sizeId: size.id,
    sizeLabel: size.label,
    name: product.name,
    shape: product.shape,
    palette: product.palette,
    photo: product.photo,
    slug: product.slug,
    unitPrice: product.price + size.delta,
    units: sizeUnits(size),
    stock: product.stock,
    qty,
  }
}

export const DELIVERY_FEE = 8000
export const FREE_DELIVERY_OVER = 100000
