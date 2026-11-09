import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api'
import { useCart, DELIVERY_FEE, FREE_DELIVERY_OVER } from '../store/cart'
import { useAuth } from '../store/auth'
import { cn, formatPrice } from '../lib/cn'
import { ProductThumb } from '../components/art/ProductImage'
import { PastryArt } from '../components/art/PastryArt'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Icon } from '../components/ui/Icon'

const STEPS = ['Your details', 'Fulfilment', 'Payment', 'Review']

const PAYMENTS = [
  { id: 'card', label: 'Card', hint: 'Visa, Mastercard, JCB', icon: 'bag' },
  { id: 'gcash', label: 'GCash', hint: 'Pay from your wallet', icon: 'spark' },
  { id: 'counter', label: 'Pay at counter', hint: 'Settle on pickup', icon: 'pin' },
]

export default function Checkout() {
  const { lines, subtotal, clear, lineKey } = useCart()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    // Only signed-in customers reach checkout, so start from their account.
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    fulfilment: 'pickup',
    address: '',
    notes: '',
    payment: 'card',
  })

  const set = (key) => (event) => {
    const value = event?.target ? event.target.value : event
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const delivery = form.fulfilment === 'delivery' && subtotal < FREE_DELIVERY_OVER ? DELIVERY_FEE : 0
  const total = subtotal + delivery

  const validate = useMemo(
    () => ({
      0: () => {
        const next = {}
        if (!form.name.trim()) next.name = 'We need a name for the order.'
        if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.'
        if (form.phone.replace(/\D/g, '').length < 7) next.phone = 'Enter a contact number.'
        return next
      },
      1: () => {
        const next = {}
        if (form.fulfilment === 'delivery' && form.address.trim().length < 8) {
          next.address = 'Give us a full delivery address.'
        }
        return next
      },
      2: () => ({}),
      3: () => ({}),
    }),
    [form],
  )

  const advance = () => {
    const found = validate[step]()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }

  const submit = async () => {
    setSubmitting(true)
    try {
      const order = await api.createOrder({
        customer: { name: form.name, email: form.email, phone: form.phone },
        fulfilment: form.fulfilment,
        address: form.address,
        notes: form.notes,
        payment: form.payment,
        items: lines,
      })
      clear()
      navigate('/orders/' + order.id)
    } catch (e) {
      setErrors({ submit: e.message })
      setSubmitting(false)
    }
  }

  if (lines.length === 0) {
    return (
      <div className="shell grid min-h-[80vh] place-items-center text-center">
        <div>
          <PastryArt shape="boule" palette="cream" className="mx-auto w-40 opacity-60" />
          <h1 className="mt-8 text-h2">Your cart is empty.</h1>
          <p className="mt-4 text-lead text-muted">Pick something out and come back.</p>
          <Button to="/menu" className="mt-8" icon="arrow" magnetic>
            Browse the menu
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="shell pb-24 pt-32 sm:pt-40">
      <Link
        to="/menu"
        className="group inline-flex items-center gap-2 text-[0.875rem] text-muted transition-colors hover:text-ink"
      >
        <Icon
          name="chevronLeft"
          className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5"
        />
        Keep shopping
      </Link>

      <h1 className="mt-8 text-h2">Checkout.</h1>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
        <div>
          {/* progress */}
          <ol className="flex flex-wrap gap-x-2 gap-y-3">
            {STEPS.map((label, i) => (
              <li key={label} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => i < step && setStep(i)}
                  disabled={i > step}
                  className={cn(
                    'flex items-center gap-2 rounded-full border px-3.5 py-2 text-[0.8125rem] transition-colors duration-300',
                    i === step
                      ? 'border-ink bg-ink text-paper'
                      : i < step
                        ? 'border-line text-ink/70 hover:border-ink/40'
                        : 'border-line text-muted',
                  )}
                  aria-current={i === step ? 'step' : undefined}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-current/15 text-[0.6875rem] tabular-nums">
                    {i < step ? <Icon name="check" className="h-3 w-3" strokeWidth={2.4} /> : i + 1}
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-10 min-h-[24rem]">
            {/* Keyed so each step slides in. No AnimatePresence here on
                purpose: gating the next step on the previous one's exit
                animation can leave the form showing the wrong panel. */}
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
                {step === 0 ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field
                      label="Full name"
                      value={form.name}
                      onChange={set('name')}
                      error={errors.name}
                      placeholder="Marve Cepedoza"
                      autoComplete="name"
                      className="sm:col-span-2"
                    />
                    <Field
                      label="Email"
                      type="email"
                      value={form.email}
                      onChange={set('email')}
                      error={errors.email}
                      hint="Your receipt and order updates go here."
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                    <Field
                      label="Mobile"
                      type="tel"
                      value={form.phone}
                      onChange={set('phone')}
                      error={errors.phone}
                      hint="We text when the order is ready."
                      placeholder="0917 000 0000"
                      autoComplete="tel"
                    />
                  </div>
                ) : null}

                {step === 1 ? (
                  <div className="grid gap-8">
                    <fieldset>
                      <legend className="eyebrow text-muted">How would you like it</legend>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {[
                          { id: 'pickup', label: 'Pick up', hint: 'Ready at the counter', icon: 'bag' },
                          { id: 'delivery', label: 'Delivery', hint: 'Within the city', icon: 'truck' },
                        ].map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => set('fulfilment')(option.id)}
                            aria-pressed={form.fulfilment === option.id}
                            className={cn(
                              'flex items-start gap-3 rounded-card border p-5 text-left transition-all duration-300',
                              form.fulfilment === option.id
                                ? 'border-ink bg-paper shadow-[0_10px_30px_-20px_rgba(27,21,18,0.6)]'
                                : 'border-line hover:border-ink/40',
                            )}
                          >
                            <Icon name={option.icon} className="mt-0.5 h-5 w-5 shrink-0" />
                            <span>
                              <span className="block font-medium">{option.label}</span>
                              <span className="mt-0.5 block text-[0.875rem] text-muted">
                                {option.hint}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    {/* The customer does not pick a time. The kitchen schedules each
                        order around the day's bake and tells the customer. */}
                    <div className="flex items-start gap-3 rounded-card border border-line bg-paper p-5">
                      <Icon name="clock" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                      <div>
                        <p className="font-medium">
                          {form.fulfilment === 'pickup' ? 'Pickup time' : 'Delivery time'}: set by our kitchen
                        </p>
                        <p className="mt-1 text-[0.875rem] leading-relaxed text-muted">
                          Once we have your order, our team schedules it around the day's bake and
                          sends the time to your email and phone. You can follow it on the
                          order page too.
                        </p>
                      </div>
                    </div>

                    {form.fulfilment === 'delivery' ? (
                      <Field
                        label="Delivery address"
                        as="textarea"
                        value={form.address}
                        onChange={set('address')}
                        error={errors.address}
                        placeholder="Unit, street, barangay, city"
                        autoComplete="street-address"
                      />
                    ) : null}

                    <Field
                      label="Notes for the kitchen"
                      as="textarea"
                      value={form.notes}
                      onChange={set('notes')}
                      hint="Allergies, a message on the cake, anything we should know."
                      placeholder="Optional"
                    />
                  </div>
                ) : null}

                {step === 2 ? (
                  <fieldset>
                    <legend className="eyebrow text-muted">Payment method</legend>
                    <div className="mt-4 grid gap-3">
                      {PAYMENTS.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => set('payment')(option.id)}
                          aria-pressed={form.payment === option.id}
                          className={cn(
                            'flex items-center gap-4 rounded-card border p-5 text-left transition-all duration-300',
                            form.payment === option.id
                              ? 'border-ink bg-paper'
                              : 'border-line hover:border-ink/40',
                          )}
                        >
                          <Icon name={option.icon} className="h-5 w-5 shrink-0" />
                          <span className="flex-1">
                            <span className="block font-medium">{option.label}</span>
                            <span className="mt-0.5 block text-[0.875rem] text-muted">
                              {option.hint}
                            </span>
                          </span>
                          <span
                            className={cn(
                              'grid h-5 w-5 place-items-center rounded-full border transition-colors',
                              form.payment === option.id
                                ? 'border-accent bg-accent text-paper'
                                : 'border-line',
                            )}
                            aria-hidden="true"
                          >
                            {form.payment === option.id ? (
                              <Icon name="check" className="h-3 w-3" strokeWidth={2.6} />
                            ) : null}
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="mt-5 text-[0.8125rem] leading-relaxed text-muted">
                      This is a front end demo. No card details are collected and no payment is
                      processed.
                    </p>
                  </fieldset>
                ) : null}

                {step === 3 ? (
                  <div className="grid gap-5">
                    {[
                      { label: 'Name', value: form.name },
                      { label: 'Contact', value: form.email + ' / ' + form.phone },
                      {
                        label: form.fulfilment === 'pickup' ? 'Pickup' : 'Delivery',
                        value:
                          (form.fulfilment === 'delivery' ? 'To ' + form.address : 'At the shop') +
                          '. We will send the time once our kitchen schedules it.',
                      },
                      {
                        label: 'Payment',
                        value: PAYMENTS.find((p) => p.id === form.payment)?.label,
                      },
                      form.notes ? { label: 'Notes', value: form.notes } : null,
                    ]
                      .filter(Boolean)
                      .map((row) => (
                        <div
                          key={row.label}
                          className="flex flex-col gap-1 border-b border-line pb-4 sm:flex-row sm:items-baseline sm:gap-6"
                        >
                          <dt className="eyebrow w-32 shrink-0 text-muted">{row.label}</dt>
                          <dd className="text-[0.9375rem]">{row.value}</dd>
                        </div>
                      ))}
                    {errors.submit ? (
                      <p className="text-[0.875rem] text-accent">{errors.submit}</p>
                    ) : null}
                  </div>
                ) : null}
            </motion.div>
          </div>

          <div className="mt-10 flex items-center gap-3">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <Button onClick={advance} icon="arrow">
                Continue
              </Button>
            ) : (
              <Button variant="accent" size="lg" onClick={submit} disabled={submitting} magnetic>
                {submitting ? 'Placing order' : 'Place order ' + formatPrice(total)}
              </Button>
            )}
          </div>
        </div>

        {/* summary rail */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-card border border-line bg-paper/70 p-6">
            <h2 className="text-h3">Order summary</h2>
            <ul className="mt-6 space-y-4">
              {lines.map((line) => (
                <li key={lineKey(line)} className="flex items-center gap-3">
                  <ProductThumb
                    photo={line.photo}
                    shape={line.shape}
                    palette={line.palette}
                    alt={line.name}
                    className="h-14 w-14"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.875rem] font-medium">{line.name}</p>
                    <p className="text-[0.8125rem] text-muted">
                      {line.sizeLabel} &middot; {line.qty}
                    </p>
                  </div>
                  <span className="text-[0.875rem] tabular-nums">
                    {formatPrice(line.unitPrice * line.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-[0.9375rem]">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">
                  {form.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}
                </dt>
                <dd className="tabular-nums">{delivery === 0 ? 'Free' : formatPrice(delivery)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-[1.0625rem] font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}
