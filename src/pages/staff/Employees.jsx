import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ROLES, STAFF_ROLES } from '../../api/mock/ops'
import { api } from '../../api'
import { useAuth } from '../../store/auth'
import { cn, formatDate } from '../../lib/cn'
import { StaffShell } from '../../components/layout/StaffShell'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { Icon } from '../../components/ui/Icon'
import { Reveal } from '../../components/motion/Reveal'

const SHIFTS = ['Open', 'Bake', 'Close']
const EMPTY = { name: '', email: '', role: 'cashier', shift: 'Open', password: '' }

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Employees() {
  const { user } = useAuth()
  const [people, setPeople] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [rowState, setRowState] = useState({})

  const load = useCallback(() => {
    setLoadError(null)
    api.employees().then(setPeople, (e) => setLoadError(e.message))
  }, [])
  useEffect(load, [load])

  const setField = (key) => (e) => {
    setDraft((d) => ({ ...d, [key]: e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined, form: undefined }))
  }

  /** Saves one change to a person and shows the result on their row. */
  const update = async (person, patch) => {
    setRowState((s) => ({ ...s, [person.id]: { busy: true } }))
    try {
      const saved = await api.updateEmployee(person.id, patch)
      setPeople((current) => current.map((p) => (p.id === saved.id ? saved : p)))
      setRowState((s) => ({ ...s, [person.id]: { note: 'Saved' } }))
    } catch (e) {
      setRowState((s) => ({ ...s, [person.id]: { error: e.message } }))
    }
    window.setTimeout(
      () => setRowState((s) => ({ ...s, [person.id]: undefined })),
      2600,
    )
  }

  const submit = async (event) => {
    event.preventDefault()
    const next = {}
    if (!draft.name.trim()) next.name = 'Enter their name.'
    if (!/^\S+@\S+\.\S+$/.test(draft.email)) next.email = 'Enter a valid work email.'
    if (draft.password.length < 8) next.password = 'At least eight characters.'
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }
    setSaving(true)
    try {
      const hired = await api.hire({ ...draft, name: draft.name.trim(), email: draft.email.trim() })
      setPeople((current) => [hired, ...current])
      setDraft(EMPTY)
      setAdding(false)
    } catch (e) {
      setErrors({ form: e.message })
    } finally {
      setSaving(false)
    }
  }

  const list = people ?? []
  const activeCount = list.filter((p) => p.active).length

  return (
    <StaffShell
      title="Employees"
      subtitle={
        people
          ? activeCount + ' active on the roster, ' + list.length + ' on file.'
          : 'Loading the roster.'
      }
      actions={
        <Button onClick={() => setAdding((v) => !v)} variant={adding ? 'outline' : 'solid'}>
          {adding ? 'Cancel' : 'Add employee'}
        </Button>
      }
    >
      <AnimatePresence>
        {adding ? (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={submit}
            className="mb-6 overflow-hidden"
            noValidate
          >
            <div className="rounded-card border border-line bg-paper p-6">
              <h2 className="text-[1.0625rem] font-medium">New employee</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
                <Field label="Name" value={draft.name} onChange={setField('name')}
                  error={errors.name} placeholder="Rico Delgado" />
                <Field label="Work email" type="email" value={draft.email}
                  onChange={setField('email')} error={errors.email}
                  placeholder="name@haileystaste.ph" />
                <Field label="Starting password" type="password" value={draft.password}
                  onChange={setField('password')} error={errors.password}
                  autoComplete="new-password" hint="They can use it to sign in straight away." />
                <Field label="Role" as="select" value={draft.role} onChange={setField('role')}>
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLES[r].label}</option>
                  ))}
                </Field>
                <Field label="Shift" as="select" value={draft.shift} onChange={setField('shift')}>
                  {SHIFTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Field>
              </div>
              {errors.form ? (
                <p className="mt-4 text-[0.875rem] text-accent" role="alert">{errors.form}</p>
              ) : null}
              <Button type="submit" variant="accent" className="mt-6" icon="arrow" disabled={saving}>
                {saving ? 'Adding' : 'Add to roster'}
              </Button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>

      {loadError ? (
        <div className="mb-6 rounded-card border border-accent/30 bg-accent/5 p-5 text-[0.875rem] text-accent" role="alert">
          {loadError}{' '}
          <button type="button" onClick={load} className="font-medium underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : null}

      <Reveal>
        <div className="overflow-x-auto rounded-card border border-line bg-paper">
          <table className="w-full min-w-[48rem] text-left">
            <caption className="sr-only">Employee roster with role and shift</caption>
            <thead>
              <tr className="border-b border-line text-[0.75rem] uppercase tracking-[0.12em] text-muted">
                <th scope="col" className="px-5 py-3.5 font-medium">Name</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Role</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Shift</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Since</th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">Access</th>
              </tr>
            </thead>
            <tbody>
              {people === null && !loadError
                ? Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="px-5 py-3">
                        <div className="h-10 animate-pulse rounded-lg bg-ground-2" />
                      </td>
                    </tr>
                  ))
                : null}
              {list.map((person) => {
                const state = rowState[person.id] ?? {}
                const isMe = person.email === user.email
                return (
                  <tr key={person.id} className="border-b border-line/60 last:border-0">
                    <th scope="row" className="px-5 py-3.5 font-normal">
                      <span className="flex items-center gap-3">
                        <span
                          className={cn(
                            'grid h-10 w-10 shrink-0 place-items-center rounded-full text-[0.8125rem] font-medium',
                            person.active ? 'bg-ink text-paper' : 'bg-ground-2 text-muted',
                          )}
                          aria-hidden="true"
                        >
                          {initials(person.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[0.9375rem]">
                            {person.name}
                            {isMe ? <span className="text-muted"> (you)</span> : null}
                          </span>
                          <span className="block truncate text-[0.75rem] text-muted">
                            {state.error ? (
                              <span className="text-accent" role="alert">{state.error}</span>
                            ) : state.note ?? person.email}
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className="px-5 py-3.5">
                      <label className="sr-only" htmlFor={'role-' + person.id}>
                        Role for {person.name}
                      </label>
                      <select
                        id={'role-' + person.id}
                        value={person.role}
                        disabled={state.busy || isMe}
                        onChange={(e) => update(person, { role: e.target.value })}
                        className="h-10 rounded-full border border-line bg-ground px-3.5 text-[0.875rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:opacity-60"
                      >
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>{ROLES[r].label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <label className="sr-only" htmlFor={'shift-' + person.id}>
                        Shift for {person.name}
                      </label>
                      <select
                        id={'shift-' + person.id}
                        value={person.shift ?? 'Open'}
                        disabled={state.busy}
                        onChange={(e) => update(person, { shift: e.target.value })}
                        className="h-10 rounded-full border border-line bg-ground px-3.5 text-[0.875rem] focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        {SHIFTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-[0.875rem] text-muted">
                      {formatDate(person.since)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => update(person, { active: !person.active })}
                          disabled={state.busy || isMe}
                          role="switch"
                          aria-checked={person.active}
                          aria-label={(person.active ? 'Suspend ' : 'Restore ') + person.name}
                          className="inline-flex items-center gap-2.5 text-[0.8125rem] disabled:opacity-50"
                        >
                          <span
                            className={cn(
                              'relative h-6 w-11 rounded-full transition-colors duration-300',
                              person.active ? 'bg-accent' : 'bg-line',
                            )}
                          >
                            <span
                              className={cn(
                                'absolute top-0.5 h-5 w-5 rounded-full bg-paper transition-all duration-300',
                                person.active ? 'left-[1.375rem]' : 'left-0.5',
                              )}
                            />
                          </span>
                          <span className={person.active ? 'text-ink' : 'text-muted'}>
                            {person.active ? 'Active' : 'Suspended'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Reveal>

      <p className="mt-5 flex items-start gap-2 text-[0.8125rem] text-muted">
        <Icon name="user" className="mt-0.5 h-4 w-4 shrink-0" />
        Role decides which console someone lands in. Suspending someone signs them out everywhere
        on their next request.
      </p>
    </StaffShell>
  )
}
