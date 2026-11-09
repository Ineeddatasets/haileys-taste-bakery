const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const TOKEN_KEY = 'htb.token'

/** False talks to the FastAPI backend; true serves demo data in the browser. */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/**
 * Whether the sign-in page offers the demo account cards and their shared
 * password. Off unless VITE_SHOW_DEMO_ACCOUNTS is "true", so a real shop
 * never advertises a manager login. Only a demo server should turn it on.
 */
export const SHOW_DEMO = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS === 'true'

/** Fired when the server rejects a stored token, so the app can sign out. */
export const SESSION_EXPIRED = 'htb:session-expired'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* private mode; the session just will not persist */
  }
}

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

function query(params) {
  const entries = Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== '')
  return entries.length ? '?' + new URLSearchParams(entries).toString() : ''
}

async function send(path, { method = 'GET', body, params, signal, auth = true } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = auth ? getToken() : null
  if (token) headers.Authorization = 'Bearer ' + token

  let response
  try {
    response = await fetch(BASE_URL + path + query(params), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ApiError(
      'Could not reach the bakery server. Check that the API is running.',
      0,
      cause,
    )
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    // FastAPI returns {detail: "..."} or {detail: [{msg}, ...]}
    const detail = payload?.detail
    const message = Array.isArray(detail)
      ? detail.map((d) => d.msg).join(', ')
      : typeof detail === 'string'
        ? detail
        : 'Request failed (' + response.status + ')'
    // A token the server no longer accepts ends the session everywhere.
    if (response.status === 401 && token) {
      setToken(null)
      window.dispatchEvent(new Event(SESSION_EXPIRED))
    }
    throw new ApiError(message, response.status, detail)
  }
  return response
}

/** JSON request. Returns null for 204 responses. */
export async function request(path, options) {
  const response = await send(path, options)
  if (response.status === 204) return null
  return response.json()
}

/** Downloads a file response, using the server's filename. */
export async function download(path, options) {
  const response = await send(path, options)
  const disposition = response.headers.get('content-disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? 'download'
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}
