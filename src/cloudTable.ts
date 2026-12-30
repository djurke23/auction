import type { Frame, Request } from './protocol'
export type Connection = { send: (move: Request) => void; close: () => void }

// One outstanding request per seat. Keep the sequence number on retry so
// an interrupted response never spends a tool or toggles readiness twice.
export function cloudTable(first: Request, receive: (data: Frame) => void): Connection {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  let code = '',
    seq = 0,
    closed = false,
    busy = false,
    timer = 0,
    failures = 0
  const queue = [first]
  function options(action?: Request | { type: 'LEAVE' }, keepalive = false) {
    return {
      method: 'POST',
      keepalive,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: action?.type === 'JOIN' ? action.code : code, key, seq, action }),
    }
  }
  async function poll() {
    if (closed || busy) return
    busy = true
    const action = queue.shift()
    if (action) seq++
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    let delay = 550
    try {
      const response = await fetch(import.meta.env.VITE_TABLE_API, {
        ...options(action),
        signal: controller.signal,
      })
      if (response.status >= 500) throw new Error()
      const data: Frame = await response.json()
      if (closed) return
      failures = 0
      if ('lobby' in data) {
        code = data.lobby.code
        const game = data.game
        delay =
          game?.phase === 'BIDDING' ? 175 : game?.phase === 'REVEAL' && !game.opened ? 145 : game ? 460 : 820
      }
      receive(data)
    } catch {
      if (closed) return
      if (action) {
        queue.unshift(action)
        seq--
      }
      if (++failures > 4) {
        receive({ error: 'Connection lost. Check your network and try again.' })
        return
      }
      delay = 450 * failures
    } finally {
      clearTimeout(timeout)
      busy = false
      if (!closed) timer = window.setTimeout(poll, queue.length && !failures ? 0 : delay)
    }
  }
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    window.removeEventListener('pagehide', close)
    seq++
    if (code) void fetch(import.meta.env.VITE_TABLE_API, options({ type: 'LEAVE' }, true)).catch(() => {})
  }
  window.addEventListener('pagehide', close)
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
