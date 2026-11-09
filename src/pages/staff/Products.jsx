import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { CATEGORY_LABELS } from '../../api/mock/ops'
import { cn, formatPrice } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { ProductThumb } from '../../components/art/ProductImage'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'

const INPUT =
  'h-10 rounded-full border border-line bg-ground px-3.5 text-right text-[0.875rem] tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60'

function Switch({ on, onToggle, disabled, label, onText, offText }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="inline-flex items-center gap-2.5 text-[0.8125rem] disabled:opacity-50"
    >
      <span
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300',
          on ? 'bg-accent' : 'bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-paper transition-all duration-300',
            on ? 'left-[1.375rem]' : 'left-0.5',
          )}
        />
      </span>
      <span className={on ? 'text-ink' : 'text-muted'}>{on ? onText : offText}</span>
    </button>
  )
}

/**
 * A number the manager types and commits with Enter or by leaving the field.
 * Keeps its own draft so a half-typed price never reaches the server.
 */
function NumberCell({ value, toDraft, fromDraft, validate, onSave, disabled, label, prefix }) {
  const [draft, setDraft] = useState(toDraft(value))
  const [invalid, setInvalid] = useState(false)
  useEffect(() => setDraft(toDraft(value)), [value, toDraft])

  const commit = () => {
    const next = fromDraft(draft)
    if (!validate(next)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    if (next !== value) onSave(next)
  }

  return (
    <label className="inline-flex items-center justify-end gap-1.5">
      <span className="sr-only">{label}</span>
      {prefix ? <span className="text-[0.8125rem] text-muted">{prefix}</span> : null}
      <input
        inputMode="decimal"
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          setDraft(e.target.value)
          setInvalid(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            setDraft(toDraft(value))
            setInvalid(false)
          }
        }}
        aria-invalid={invalid}
        className={cn(INPUT, 'w-24', invalid && 'border-accent ring-2 ring-accent/20')}
      />
    </label>
  )
}

const pesos = (cents) => (cents / 100).toFixed(2)
const toCents = (text) => Math.round(Number(String(text).replace(/[,\s₱]/g, '')) * 100)
const validPrice = (cents) => Number.isFinite(cents) && cents > 0 && cents <= 10000000
const asText = (n) => String(n)
const toInt = (text) => Number(String(text).trim())
const validPar = (n) => Number.isInteger(n) && n >= 0 && n <= 100000

/** The manager's catalogue: prices, par levels, what is featured, what is on the menu. */
export default function Products() {
  const [products, setProducts] = useState(null)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [rowState, setRowState] = useState({})

  const load = useCallback(() => {
    setError(null)
    api.manageProducts().then(setProducts, (e) => setError(e.message))
  }, [])
  useEffect(load, [load])

  const save = async (product, patch) => {
    setRowState((s) => ({ ...s, [product.id]: { busy: true } }))
    try {
      const saved = await api.updateProduct(product.id, patch)
      setProducts((current) => current.map((p) => (p.id === saved.id ? saved : p)))
      setRowState((s) => ({ ...s, [product.id]: { note: 'Saved' } }))
    } catch (e) {
      setRowState((s) => ({ ...s, [product.id]: { error: e.message } }))
    }
    window.setTimeout(() => setRowState((s) => ({ ...s, [product.id]: undefined })), 2600)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (products ?? []).filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.category.includes(q),
    )
  }, [products, query])

  const onMenu = (products ?? []).filter((p) => p.active).length

  return (
    <StaffShell
      title="Products"
      subtitle={
        products
          ? onMenu + ' of ' + products.length + ' items on the menu. Changes reach the storefront and till at once.'
          : 'Loading the catalogue.'
      }
      actions={
        <Button variant="outline" onClick={load} aria-label="Refresh products">
          Refresh
        </Button>
      }
    >
      <label className="relative block sm:max-w-xs">
        <span className="sr-only">Search products</span>
        <Icon
          name="search"
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          className="h-11 w-full rounded-full border border-line bg-paper pl-10 pr-4 text-[0.875rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
      </label>

      {error ? (
        <div className="mt-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      <div className="mt-6 overflow-x-auto rounded-card border border-line bg-paper">
        <table className="w-full min-w-[56rem] text-left">
          <caption className="sr-only">Every product with its price, par level and menu status</caption>
          <thead>
            <tr className="border-b border-line text-[0.75rem] uppercase tracking-[0.12em] text-muted">
              <th scope="col" className="px-5 py-3.5 font-medium">Item</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">Base price</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">Par</th>
              <th scope="col" className="px-5 py-3.5 text-right font-medium">On hand</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Featured</th>
              <th scope="col" className="px-5 py-3.5 font-medium">Menu</th>
            </tr>
          </thead>
          <tbody>
            {products === null && !error
              ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-5 py-2">
                      <div className="h-10 animate-pulse rounded-lg bg-ground-2" />
                    </td>
                  </tr>
                ))
              : null}
            {visible.map((product) => {
              const state = rowState[product.id] ?? {}
              return (
                <tr
                  key={product.id}
                  className={cn('border-b border-line/60 last:border-0', !product.active && 'bg-ground/50')}
                >
                  <th scope="row" className="px-5 py-3 font-normal">
                    <span className="flex items-center gap-3">
                      <ProductThumb
                        photo={product.photo}
                        shape={product.shape}
                        palette={product.palette}
                        alt=""
                        className={cn('h-10 w-10', !product.active && 'opacity-50')}
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-[0.9375rem]">{product.name}</span>
                        <span className="block truncate text-[0.75rem] text-muted">
                          {state.error ? (
                            <span className="text-accent" role="alert">{state.error}</span>
                          ) : state.busy ? (
                            'Saving'
                          ) : (
                            state.note ??
                            (CATEGORY_LABELS[product.category] ?? product.category) +
                              ' · from ' + formatPrice(product.price)
                          )}
                        </span>
                      </span>
                    </span>
                  </th>
                  <td className="px-5 py-3 text-right">
                    <NumberCell
                      value={product.price}
                      toDraft={pesos}
                      fromDraft={toCents}
                      validate={validPrice}
                      onSave={(price) => save(product, { price })}
                      disabled={state.busy}
                      label={'Base price for ' + product.name + ', in pesos'}
                      prefix="₱"
                    />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <NumberCell
                      value={product.par}
                      toDraft={asText}
                      fromDraft={toInt}
                      validate={validPar}
                      onSave={(par) => save(product, { par })}
                      disabled={state.busy}
                      label={'Par level for ' + product.name}
                    />
                  </td>
                  <td className="px-5 py-3 text-right text-[0.875rem] tabular-nums">
                    {product.stock}
                    <span className="ml-1 text-[0.75rem] text-muted">{product.unit}</span>
                  </td>
                  <td className="px-5 py-3">
                    <Switch
                      on={product.featured}
                      onToggle={() => save(product, { featured: !product.featured })}
                      disabled={state.busy}
                      label={(product.featured ? 'Unfeature ' : 'Feature ') + product.name}
                      onText="Featured"
                      offText="No"
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Switch
                      on={product.active}
                      onToggle={() => save(product, { active: !product.active })}
                      disabled={state.busy}
                      label={(product.active ? 'Take off the menu: ' : 'Put back on the menu: ') + product.name}
                      onText="On menu"
                      offText="Hidden"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-5 flex items-start gap-2 text-[0.8125rem] text-muted">
        <Icon name="bag" className="mt-0.5 h-4 w-4 shrink-0" />
        Prices include VAT. Larger sizes keep their price difference from the base. A hidden item
        disappears from the storefront, the till and stock counts, and cannot be ordered.
      </p>
    </StaffShell>
  )
}
