import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { ROLES } from '../api/mock/ops'
import { setToken, getToken, SESSION_EXPIRED } from '../api/client'
import { api } from '../api'

const AuthContext = createContext(null)
const USER_KEY = 'htb.user'

function readUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw || !getToken()) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  // The server rejected the stored token (expired, or the account was
  // suspended), so drop the local session too.
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      try {
        localStorage.removeItem(USER_KEY)
      } catch {
        /* nothing to do */
      }
    }
    window.addEventListener(SESSION_EXPIRED, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [])

  // The saved session is only a guess until the server confirms it. A manager
  // may have changed this account's role or suspended it since it was saved,
  // so ask once on load. A rejected token fires SESSION_EXPIRED above; a
  // network failure keeps the saved session so the pages can report it.
  useEffect(() => {
    if (!getToken()) return
    let live = true
    api.me().then(
      (fresh) => {
        if (!live) return
        setUser((current) => {
          if (!current) return current
          const next = { ...current, ...fresh }
          try {
            localStorage.setItem(USER_KEY, JSON.stringify(next))
          } catch {
            /* private mode */
          }
          return next
        })
      },
      () => {},
    )
    return () => {
      live = false
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isStaff: user ? user.role !== 'customer' : false,
      signIn: (next) => {
        setUser(next)
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(next))
        } catch {
          /* private mode; the session just will not persist */
        }
      },
      signOut: () => {
        setUser(null)
        setToken(null)
        try {
          localStorage.removeItem(USER_KEY)
        } catch {
          /* nothing to do */
        }
      },
      home: user ? (ROLES[user.role]?.home ?? '/') : '/',
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
