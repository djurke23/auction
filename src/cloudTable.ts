import type { Frame, Request } from './protocol'
export type SeatSave = { key: string; code: string; seq: number; expires: number; solo: boolean }
const slot = (name: string) => 'auction.seat.' + name
export function savedSeat(handle = '') {
  try {
    const saved = JSON.parse(localStorage.getItem(slot(handle)) ?? 'null') as SeatSave | null
    if (
      saved &&
      saved.expires > Date.now() &&
      /^[A-Z0-9]{6}$/.test(saved.code) &&
      /^[a-f0-9]{32}$/.test(saved.key) &&
      Number.isSafeInteger(saved.seq)
    )
      return saved
  } catch {}
}
export type Connection = { send: (move: Request) => void; close: (leave?: boolean) => void }

// One outstanding request per seat. Keep the sequence number on retry so
// an interrupted response never spends a tool or toggles readiness twice.
export function cloudTable(
  first: Request,
  receive: (data: Frame) => void,
  status: (offline: boolean) => void,
  handle = '',
  saved?: SeatSave,
): Connection {
  const key =
    saved?.key ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  let code = saved?.code ?? '',
    seq = saved?.seq ?? 0,
    closed = false,
    busy = false,
    timer = 0,
    failures = 0
  const queue = saved ? [] : [first]
  const solo = saved?.solo ?? (first.type === 'CREATE' && !!first.solo)
  const persist = () => {
    try {
      if (code)
        localStorage.setItem(
          slot(handle),
          JSON.stringify({ code, key, seq, solo, expires: Date.now() + (solo ? 86400000 : 120000) }),
        )
    } catch {}
  }
  function options(action?: Request | { type: 'LEAVE' }, keepalive = false) {
    return {
      method: 'POST',
      keepalive,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: action?.type === 'JOIN' ? action.code : code, key, seq, action }),
    }
  }
  async function poll() {
    if (closed || busy || document.hidden) return
    busy = true
    const action = queue.shift()
    if (action) {
      seq++
      persist()
    }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    let delay = 550
    try {
      const sent = performance.now()
      const response = await fetch(import.meta.env.VITE_TABLE_API, {
        ...options(action),
        signal: controller.signal,
      })
      if (response.status === 429 || response.status >= 500) throw new Error()
      const data: Frame = await response.json()
      if (closed) return
      failures = 0
      status(false)
      if ('lobby' in data) {
        code = data.lobby.code
        persist()
        const game = data.game
        const lag = Math.min(500, (performance.now() - sent) / 2)
        if (game?.phase === 'BIDDING') game.time = Math.max(0, game.time - lag)
        if (game?.online?.previewMs) game.online.previewMs = Math.max(0, game.online.previewMs - lag)
        delay = game?.online?.six?.closing
          ? 250
          : game?.phase === 'BIDDING'
            ? game.time < 2000
              ? 95
              : 195
            : game?.phase === 'REVEAL' && !game.opened
              ? 145
              : game
                ? 460
                : 820
      }
      receive(data)
    } catch {
      if (closed) return
      if (action) {
        queue.unshift(action)
        seq--
      }
      status(true)
      delay = Math.min(4500, 400 * 2 ** Math.min(4, failures++) + Math.random() * 150)
    } finally {
      clearTimeout(timeout)
      busy = false
      if (!closed) timer = window.setTimeout(poll, queue.length && !failures ? 0 : delay)
    }
  }
  function wake() {
    clearTimeout(timer)
    if (!document.hidden) void poll()
  }
  function lost() {
    status(true)
  }
  function close(leave = true) {
    if (closed) return
    closed = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', wake)
    window.removeEventListener('offline', lost)
    window.removeEventListener('pageshow', wake)
    if (!leave) return
    try {
      if (savedSeat(handle)?.key === key) localStorage.removeItem(slot(handle))
    } catch {}
    seq += 2
    if (code) void fetch(import.meta.env.VITE_TABLE_API, options({ type: 'LEAVE' }, true)).catch(() => {})
  }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  window.addEventListener('offline', lost)
  window.addEventListener('pageshow', wake)
  void poll()
  return {
    close,
    send(action) {
      if (!closed && queue.length < 8) {
        queue.push(action)
        clearTimeout(timer)
        void poll()
      }
    },
  }
}
