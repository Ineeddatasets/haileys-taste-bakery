import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Keeps Tab inside a drawer or sheet, restores focus to whatever opened it,
 * and wires Escape to close.
 *
 * The close callback is read through a ref rather than listed as an effect
 * dependency. Callers usually pass a fresh function each render, and the cart
 * rebuilds its callback whenever its contents change, so the trap used to
 * tear down and set up again on every update, throwing keyboard focus from
 * the quantity button onto the close button.
 */
export function useFocusTrap(ref, active, onClose) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    if (!active) return undefined
    const node = ref.current
    if (!node) return undefined

    const opener = document.activeElement
    const first = node.querySelector(FOCUSABLE)
    first?.focus()

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close.current?.()
        return
      }
      if (event.key !== 'Tab') return

      const items = [...node.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null,
      )
      if (items.length === 0) return
      const head = items[0]
      const tail = items[items.length - 1]

      if (event.shiftKey && document.activeElement === head) {
        event.preventDefault()
        tail.focus()
      } else if (!event.shiftKey && document.activeElement === tail) {
        event.preventDefault()
        head.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [ref, active])
}
