import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATEGORY_KEYS, CATEGORY_LABELS } from '../../api/mock/ops'
import { api } from '../../api'
import { formatPrice, cn } from '../../lib/cn'
import { useAuth } from '../../store/auth'
import { StaffShell } from '../../components/layout/StaffShell'
import { ColumnChart } from '../../components/charts/ColumnChart'
import { StackedBar } from '../../components/charts/StackedBar'
import { BarList, StatTile } from '../../components/charts/BarList'
import { CATEGORY_COLOR, STATUS } from '../../components/charts/tokens'
import { ProductThumb } from '../../components/art/ProductImage'
import { Icon } from '../../components/ui/Icon'
import { ScheduleControl } from '../../components/ui/ScheduleControl'
import { Reveal } from '../../components/motion/Reveal'

const RANGES = [
  { id: 7, label: '7 days' },
  { id: 14, label: '14 days' },
]

const REFRESH_MS = 60000

function pctChange(now, prev) {
  if (!prev) return 0
  return ((now - prev) / prev) * 100
}

function greeting() {
  const hour = new Date().getHours()
  // Past midnight it is still evening; nobody is wished good morning at 1 AM.
  return hour < 5 ? 'Good evening' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

function Panel({ title, hint, children, className, action }) {
  return (
    <section className={cn('rounded-card border border-line bg-paper p-6', className)}>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="text-[1.0625rem] font-medium">{title}</h2>
          {hint ? <p className="mt-1 text-[0.8125rem] text-muted">{hint}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  )
}

function PanelLink({ to, children }) {
  return (
    <Link
      to={to}
      className="text-[0.8125rem] text-muted underline underline-offset-4 transition-colors hover:text-ink"
    >
      {children}
    </Link>
  )
}

function Skeleton() {
  return (
    <div className="grid gap-5" aria-label="Loading the dashboard">
      <div className="h-36 animate-pulse rounded-card bg-ground-2" />
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="h-80 animate-pulse rounded-card bg-ground-2 xl:col-span-2" />
        <div className="h-80 animate-pulse rounded-card bg-ground-2" />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [range, setRange] = useState(14)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    api.dashboard(range).then(
      (next) => {
        setData(next)
        setError(null)
      },
      (e) => setError(e.message),
    )
  }, [range])

  // The counter keeps selling while the dashboard is open.
  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const firstName = user.name.split(' ')[0]
  const asOf = data
    ? new Date(data.asOf).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
    : null

  return (
    <StaffShell
      title={greeting() + ', ' + firstName + '.'}
      subtitle={
        asOf
          ? 'Everything from the counter, the bench and the books, as of ' + asOf + '.'
          : 'Everything from the counter, the bench and the books.'
      }
      actions={
        <div className="flex gap-1 rounded-full border border-line p-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              aria-pressed={range === r.id}
              className={cn(
                'rounded-full px-4 py-2 text-[0.8125rem] transition-colors duration-300',
                range === r.id ? 'bg-ink text-paper' : 'text-ink/60 hover:text-ink',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      }
    >
      {error ? (
        <div className="mb-5 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {error}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      {!data ? (
        error ? null : <Skeleton />
      ) : (
        <DashboardBody data={data} range={range} onChanged={load} />
      )}
    </StaffShell>
  )
}

function DashboardBody({ data, range, onChanged }) {
  const { kpis, salesByDay, topProducts, inventory, openOrders } = data
  const unscheduled = openOrders.filter((o) => !o.slot).length

  const columns = salesByDay.map((d) => ({ label: d.date, value: Math.round(d.total / 100) }))

  const categorySegments = CATEGORY_KEYS.map((k) => ({
    id: k,
    label: CATEGORY_LABELS[k],
    value: salesByDay.reduce((sum, d) => sum + (d.split[k] ?? 0), 0),
    color: CATEGORY_COLOR[k],
  }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value)
  const categoryTotal = categorySegments.reduce((s, x) => s + x.value, 0)

  const topRows = topProducts
    .filter((p) => p.units > 0)
    .map((p) => ({ id: p.id, label: p.name, value: p.units }))

  const shortfalls = inventory
    .filter((r) => r.status !== 'good')
    .sort((a, b) => a.onHand / (a.par || 1) - b.onHand / (b.par || 1))

  const shortDate = (iso) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })

  return (
    <>
      {/* Real-time sales: headline figures, not a chart */}
      <Reveal>
        <section className="rounded-card border border-line bg-paper p-6 sm:p-7">
          {/* The revenue figure is the number the dashboard leads with, so its
              cell gets extra width rather than clipping the value. */}
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <StatTile
              hero
              label="Revenue today"
              value={formatPrice(kpis.revenue.value)}
              delta={pctChange(kpis.revenue.value, kpis.revenue.prev)}
              hint="vs yesterday"
            />
            <StatTile
              label="Transactions"
              value={kpis.transactions.value.toLocaleString()}
              delta={pctChange(kpis.transactions.value, kpis.transactions.prev)}
              hint="vs yesterday"
            />
            <StatTile
              label="Average basket"
              value={formatPrice(kpis.basket.value)}
              delta={pctChange(kpis.basket.value, kpis.basket.prev)}
              hint="vs yesterday"
            />
            <StatTile
              label="Items sold"
              value={kpis.items.value.toLocaleString()}
              delta={pctChange(kpis.items.value, kpis.items.prev)}
              hint="vs yesterday"
            />
          </div>
        </section>
      </Reveal>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Reveal className="xl:col-span-2" delay={0.05}>
          <Panel title="Revenue by day" hint={'Last ' + range + ' days, in pesos'} className="h-full">
            <ColumnChart
              data={columns}
              formatValue={(v) => (v >= 1000 ? '₱' + (v / 1000).toFixed(0) + 'k' : '₱' + v)}
              formatLabel={(d) => shortDate(d.label)}
              ariaLabel={'Revenue by day for the last ' + range + ' days'}
            />
          </Panel>
        </Reveal>

        <Reveal delay={0.1}>
          <Panel title="Where the money came from" hint="Share of revenue by category">
            {categoryTotal > 0 ? (
              <StackedBar
                segments={categorySegments}
                total={categoryTotal}
                formatValue={formatPrice}
                ariaLabel="Share of revenue by product category"
              />
            ) : (
              <p className="text-[0.875rem] text-muted">No sales in this period yet.</p>
            )}
          </Panel>
        </Reveal>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Reveal delay={0.05}>
          <Panel
            title="Top products"
            hint="Units sold in the last seven days"
            className="h-full"
            action={<PanelLink to="/admin/reports">All items</PanelLink>}
          >
            {topRows.length ? (
              <BarList
                rows={topRows}
                formatValue={(v) => v.toLocaleString() + ' pcs'}
                ariaLabel="Top products by units sold"
              />
            ) : (
              <p className="text-[0.875rem] text-muted">Nothing sold this week yet.</p>
            )}
          </Panel>
        </Reveal>

        <Reveal delay={0.1}>
          <Panel
            title="Inventory status"
            hint={shortfalls.length + ' of ' + inventory.length + ' items below par'}
            className="h-full"
            action={<PanelLink to="/staff">Open</PanelLink>}
          >
            {shortfalls.length ? (
              <ul className="space-y-3">
                {shortfalls.slice(0, 6).map((row) => {
                  const color = STATUS[row.status === 'low' ? 'warning' : 'critical']
                  return (
                    <li key={row.id} className="flex items-center gap-3">
                      <ProductThumb
                        photo={row.photo}
                        shape={row.shape}
                        palette={row.palette}
                        alt=""
                        className="h-9 w-9"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.875rem]">{row.name}</span>
                        <span className="mt-1 block h-1.5 w-full rounded-full bg-ground-2">
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: Math.min(100, (row.onHand / (row.par || 1)) * 100) + '%',
                              background: color,
                            }}
                          />
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5" style={{ color }}>
                        <Icon
                          name={row.status === 'low' ? 'clock' : 'spark'}
                          className="h-3.5 w-3.5"
                          strokeWidth={2}
                        />
                        <span className="text-[0.8125rem] tabular-nums">
                          {row.onHand}/{row.par}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-[0.875rem] text-muted">Everything is at or above par.</p>
            )}
          </Panel>
        </Reveal>

        <Reveal delay={0.15}>
          <Panel
            title="On the bench"
            hint={
              openOrders.length +
              (openOrders.length === 1 ? ' order' : ' orders') +
              ' still open' +
              (unscheduled ? ', ' + unscheduled + ' without a time' : '')
            }
            className="h-full"
          >
            {openOrders.length ? (
              <ul className="space-y-3">
                {openOrders.map((o) => (
                  <li key={o.id} className="border-b border-line/60 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-[0.875rem] tabular-nums">{o.id}</span>
                        <span className="block truncate text-[0.75rem] text-muted">{o.customer}</span>
                      </span>
                      <Icon
                        name={o.fulfilment === 'delivery' ? 'truck' : 'bag'}
                        className="h-4 w-4 shrink-0 text-muted"
                        aria-label={o.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}
                      />
                    </div>
                    <ScheduleControl order={o} onSaved={onChanged} className="mt-2" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.875rem] text-muted">The bench is clear.</p>
            )}
          </Panel>
        </Reveal>
      </div>

      {salesByDay.length ? (
        <p className="mt-8 text-[0.8125rem] text-muted">
          Figures cover {shortDate(salesByDay[0].date)} to{' '}
          {shortDate(salesByDay[salesByDay.length - 1].date)} and refresh every minute.
        </p>
      ) : null}
    </>
  )
}
