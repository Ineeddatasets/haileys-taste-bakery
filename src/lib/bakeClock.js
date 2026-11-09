import { useEffect, useState } from 'react'
import { PRODUCTS } from '../api/mock/products'

export const OPEN_AT = 6 * 60
export const CLOSE_AT = 18 * 60

/** "6:30 AM" to minutes after midnight. "All day" counts as already out. */
export function toMinutes(label) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(label ?? '')
  if (!match) return 0
  let hours = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hours += 12
  return hours * 60 + Number(match[2])
}

/** Re-renders once a minute so time-based copy stays current. */
export function useMinutesNow() {
  const read = () => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  }
  const [minutes, setMinutes] = useState(read)
  useEffect(() => {
    const timer = setInterval(() => setMinutes(read()), 60000)
    return () => clearInterval(timer)
  }, [])
  return minutes
}

export function shopStatus(minutes) {
  const open = minutes >= OPEN_AT && minutes < CLOSE_AT
  return {
    open,
    label: open
      ? 'Open now, closes at 6:00 PM'
      : minutes < OPEN_AT
        ? 'Opens at 6:00 AM'
        : 'Closed, opens tomorrow at 6:00 AM',
  }
}

/** The next item due out of the oven, rolling over to tomorrow after the last bake. */
export function nextBake(minutes) {
  const timed = PRODUCTS.filter((p) => p.bakeTime !== 'All day').sort(
    (a, b) => toMinutes(a.bakeTime) - toMinutes(b.bakeTime),
  )
  const upcoming = timed.find((p) => toMinutes(p.bakeTime) > minutes)
  return upcoming ? { product: upcoming, tomorrow: false } : { product: timed[0], tomorrow: true }
}
