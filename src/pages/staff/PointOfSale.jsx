import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { CATEGORIES } from '../../api/mock/products'
import { api } from '../../api'
import { VAT_RATE } from '../../api/mock/ops'
import { cn, formatPrice } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { ProductImage, ProductThumb } from '../../components/art/ProductImage'
import { PastryArt } from '../../components/art/PastryArt'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Stepper } from '../../components/ui/Stepper'

const TENDER_PRESETS = [10000, 20000, 50000, 100000]

const METHODS = [
  { id: 'cash', label: 'Cash', icon: 'bag' },
  { id: 'card', label: 'Card', icon: 'star' },
  { id: 'gcash', label: 'GCash', icon: 'spark' },
]

function Receipt({ sale, onNewSale }) {
  const paidCash = sale.method === 'Cash'
  return (
    <div className="mx-auto max-w-md">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-card border border-line bg-paper p-7"
      >
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-paper">
            <Icon name="check" className="h-6 w-6" strokeWidth={2.4} />
          </span>
          <h2 className="mt-5 text-h3 tabular-nums">{formatPrice(sale.total)}</h2>
          <p className="mt-2 text-[0.875rem] text-muted">
            Receipt {sale.reference} &middot; paid by {sale.method}
          </p>
        </div>

        <dl className="mt-7 space-y-2 border-t border-dashed border-line pt-5 text-[0.875rem]">
          {sale.items.map((line) => (
            <div key={line.productId} className="flex justify-between gap-4">
              <dt className="min-w-0 truncate">
                {line.qty} &times; {line.name}
              </dt>
              <dd className="shrink-0 tabular-nums">{formatPrice(line.unitPrice * line.qty)}</dd>
            </div>
          ))}
        </dl>

        <dl className="mt-5 space-y-2 border-t border-dashed border-line pt-5 text-[0.875rem]">
          <div className="flex justify-between">
            <dt className="text-muted">Net of VAT</dt>
            <dd className="tabular-nums">{formatPrice(sale.net)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">VAT 12%</dt>
            <dd className="tabular-nums">{formatPrice(sale.vat)}</dd>
          </div>
          {sale.discount > 0 ? (
            <div className="flex justify-between">
              <dt className="text-muted">Discount</dt>
              <dd className="tabular-nums text-accent">-{formatPrice(sale.discount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-line pt-3 text-[1.0625rem] font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(sale.total)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Paid by {sale.method}</dt>
            <dd className="tabular-nums">{formatPrice(sale.tendered)}</dd>
          </div>
          {paidCash ? (
            <div className="flex justify-between text-[1.0625rem] font-medium">
              <dt>Change</dt>
              <dd className="tabular-nums">{formatPrice(sale.change)}</dd>
            </div>
          ) : null}
        </dl>

        <p className="mt-6 text-center text-[0.75rem] text-muted">
          Served by {sale.cashier} &middot;{' '}
          {new Date(sale.createdAt).toLocaleString('en-PH', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </p>
      </motion.div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={onNewSale} variant="accent" size="lg" icon="arrow" magnetic>
          New sale
        </Button>
        <Button onClick={() => window.print()} variant="outline" size="lg">
          Print receipt
        </Button>
      </div>
    </div>
  )
}

export default function PointOfSale() {
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [lines, setLines] = useState([])
  const [discountPct, setDiscountPct] = useState(0)
  const [method, setMethod] = useState('cash')
  const [tendered, setTendered] = useState(0)
  const [sale, setSale] = useState(null)
  const [catalog, setCatalog] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [payError, setPayError] = useState(null)
  const [paying, setPaying] = useState(false)

  // Live stock matters at the till, so the catalogue reloads after each sale.
  const loadCatalog = useCallback(() => {
    setLoadError(null)
    api.listProducts().then(setCatalog, (e) => setLoadError(e.message))
  }, [])
  useEffect(loadCatalog, [loadCatalog])

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (catalog ?? []).filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q)),
    )
  }, [catalog, category, query])

  const gross = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0)
  const discount = Math.round((gross * discountPct) / 100)
  const total = gross - discount
  const net = Math.round(total / (1 + VAT_RATE))
  const vat = total - net
  const change = Math.max(0, tendered - total)
  const canPay = !paying && lines.length > 0 && (method !== 'cash' || tendered >= total)

  const addItem = (product) => {
    const key = String(product.id)
    setPayError(null)
    setLines((current) => {
      const found = current.find((l) => l.key === key)
      if (found) {
        return current.map((l) =>
          l.key === key ? { ...l, qty: Math.min(l.stock, l.qty + 1) } : l,
        )
      }
      if (product.stock <= 0) return current
      return [
        ...current,
        {
          key,
          productId: product.id,
          stock: product.stock,
          name: product.name,
          shape: product.shape,
          palette: product.palette,
          photo: product.photo,
          unitPrice: product.price,
          qty: 1,
        },
      ]
    })
  }

  const setQty = (key, qty) =>
    setLines((current) =>
      current.map((l) => (l.key === key ? { ...l, qty } : l)).filter((l) => l.qty > 0),
    )

  // The server prices the sale, checks stock and writes the receipt; the
  // totals shown on the ticket are only a preview of that.
  const completeSale = async () => {
    setPaying(true)
    setPayError(null)
    try {
      const receipt = await api.createSale({
        items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
        discountPct,
        method,
        tendered: method === 'cash' ? tendered : 0,
      })
      setSale(receipt)
      loadCatalog()
    } catch (e) {
      setPayError(e.message)
      loadCatalog()
    } finally {
      setPaying(false)
    }
  }

  const newSale = () => {
    setSale(null)
    setPayError(null)
    setLines([])
    setDiscountPct(0)
    setTendered(0)
    setMethod('cash')
  }

  if (sale) {
    return (
      <StaffShell title="Sale complete" subtitle={'Receipt ' + sale.reference}>
        <Receipt sale={sale} onNewSale={newSale} />
      </StaffShell>
    )
  }

  return (
    <StaffShell
      title="Point of sale"
      subtitle="Tap an item to ring it up. The counter is open until 6:00 PM."
      actions={
        lines.length > 0 ? (
          <Button variant="outline" onClick={() => setLines([])}>
            Clear ticket
          </Button>
        ) : null
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        {/* item grid */}
        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ul className="no-scrollbar flex gap-1 overflow-x-auto px-1 py-1">
              {CATEGORIES.map((c) => {
                const active = c.id === category
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setCategory(c.id)}
                      aria-pressed={active}
                      className={cn(
                        'relative whitespace-nowrap rounded-full px-4 py-2.5 text-[0.875rem] transition-colors duration-300',
                        active ? 'text-paper' : 'text-ink/60 hover:text-ink',
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="pos-category"
                          className="absolute inset-0 rounded-full bg-ink"
                          transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative">{c.label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="relative shrink-0">
              <Icon
                name="search"
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find an item"
                aria-label="Find an item"
                className="h-11 w-full rounded-full border border-line bg-paper pl-11 pr-4 text-[0.875rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:w-52"
              />
            </div>
          </div>

          {loadError ? (
            <div className="mt-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
              {loadError}{' '}
              <button type="button" onClick={loadCatalog} className="font-medium underline underline-offset-4">
                Try again
              </button>
            </div>
          ) : null}
          {catalog === null && !loadError ? (
            <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4" aria-label="Loading items">
              {Array.from({ length: 8 }).map((_, i) => (
                <li key={i} className="aspect-[3/4] animate-pulse rounded-card bg-ground-2" />
              ))}
            </ul>
          ) : null}
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
            {items.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  onClick={() => addItem(product)}
                  disabled={product.stock <= 0}
                  className="group flex h-full w-full flex-col rounded-card border border-line bg-paper p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/30 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
                >
                  <ProductImage
                    photo={product.photo}
                    shape={product.shape}
                    palette={product.palette}
                    alt=""
                    width={320}
                    priority
                    rounded="rounded-lg"
                    className="aspect-square w-full"
                    imgClassName="transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="mt-3 line-clamp-2 text-[0.875rem] font-medium leading-snug">
                    {product.name}
                  </span>
                  <span className="mt-1 flex justify-between gap-2 text-[0.8125rem] tabular-nums text-muted">
                    <span>{formatPrice(product.price)}</span>
                    <span className={cn(product.stock <= 5 && 'text-accent')}>
                      {product.stock <= 0 ? 'Sold out' : product.stock + ' left'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* ticket */}
        <aside className="xl:sticky xl:top-6 xl:self-start">
          <div className="flex max-h-[calc(100svh-3rem)] flex-col rounded-card border border-line bg-paper">
            <header className="flex items-baseline justify-between border-b border-line px-5 py-4">
              <h2 className="text-[1.0625rem] font-medium">Ticket</h2>
              <span className="text-[0.8125rem] text-muted">
                {lines.reduce((s, l) => s + l.qty, 0)} item
                {lines.reduce((s, l) => s + l.qty, 0) === 1 ? '' : 's'}
              </span>
            </header>

            {lines.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <PastryArt shape="boule" palette="cream" className="mx-auto w-24 opacity-50" />
                <p className="mt-4 text-[0.875rem] text-muted">Nothing rung up yet.</p>
              </div>
            ) : (
              <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                {lines.map((line) => (
                    <motion.li
                      key={line.key}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center gap-3 py-3">
                        <ProductThumb
                          photo={line.photo}
                          shape={line.shape}
                          palette={line.palette}
                          alt=""
                          className="h-11 w-11"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[0.875rem] font-medium">{line.name}</p>
                          <p className="text-[0.8125rem] tabular-nums text-muted">
                            {formatPrice(line.unitPrice * line.qty)}
                          </p>
                        </div>
                        <Stepper
                          value={line.qty}
                          onChange={(q) => setQty(line.key, q)}
                          min={0}
                          max={line.stock}
                          label={line.name + ' quantity'}
                        />
                      </div>
                    </motion.li>
                  ))}
              </ul>
            )}

            <div className="border-t border-line px-5 py-4">
              <fieldset>
                <legend className="eyebrow text-muted">Discount</legend>
                <div className="mt-3 flex gap-2">
                  {[0, 5, 10, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPct(pct)}
                      aria-pressed={discountPct === pct}
                      className={cn(
                        'flex-1 rounded-full border py-2 text-[0.8125rem] tabular-nums transition-all duration-300',
                        discountPct === pct
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line hover:border-ink/40',
                      )}
                    >
                      {pct === 0 ? 'None' : pct + '%'}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="mt-5">
                <legend className="eyebrow text-muted">Payment</legend>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      aria-pressed={method === m.id}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-xl border py-3 text-[0.8125rem] transition-all duration-300',
                        method === m.id
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line hover:border-ink/40',
                      )}
                    >
                      <Icon name={m.icon} className="h-4 w-4" />
                      {m.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {method === 'cash' ? (
                <div className="mt-5">
                  <label htmlFor="tendered" className="eyebrow text-muted">
                    Cash tendered
                  </label>
                  <input
                    id="tendered"
                    type="number"
                    min={0}
                    value={tendered ? tendered / 100 : ''}
                    onChange={(e) => setTendered(Math.round(Number(e.target.value) * 100) || 0)}
                    placeholder="0.00"
                    className="mt-2 h-11 w-full rounded-xl border border-line bg-ground px-4 text-[0.9375rem] tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  />
                  <div className="mt-2 flex gap-2">
                    {TENDER_PRESETS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setTendered(amount)}
                        className="flex-1 rounded-full border border-line py-1.5 text-[0.75rem] tabular-nums transition-colors hover:border-ink/40"
                      >
                        {formatPrice(amount)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-[0.875rem]">
                <div className="flex justify-between">
                  <dt className="text-muted">Net of VAT</dt>
                  <dd className="tabular-nums">{formatPrice(net)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">VAT 12%</dt>
                  <dd className="tabular-nums">{formatPrice(vat)}</dd>
                </div>
                {discount > 0 ? (
                  <div className="flex justify-between">
                    <dt className="text-muted">Discount {discountPct}%</dt>
                    <dd className="tabular-nums text-accent">-{formatPrice(discount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-line pt-3 text-[1.125rem] font-medium">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatPrice(total)}</dd>
                </div>
                {method === 'cash' && tendered > 0 ? (
                  <div className="flex justify-between text-[1.0625rem]">
                    <dt className="text-muted">Change</dt>
                    <dd className="tabular-nums">{formatPrice(change)}</dd>
                  </div>
                ) : null}
              </dl>

              {payError ? (
                <p className="mt-4 text-[0.875rem] text-accent" role="alert">
                  {payError}
                </p>
              ) : null}
              <Button
                onClick={completeSale}
                disabled={!canPay}
                variant="accent"
                size="lg"
                className="mt-4 w-full"
              >
                {paying
                  ? 'Recording sale'
                  : method === 'cash' && lines.length > 0 && tendered < total
                    ? 'Cash is short'
                    : 'Take payment'}
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </StaffShell>
  )
}
