import { randomInt } from 'node:crypto'
import type { Server } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import { Room } from './room'
import type { Frame, Request } from '../src/protocol'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function newCode() {
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
}

export function attach(server: Server, lanOrigin?: string) {
  const ws = new WebSocketServer({ noServer: true, maxPayload: 12500 })
  const rooms = new Map<string, Room>()
  type Client = { socket: WebSocket; seat: number; inviteOrigin?: string; alive: boolean; last: string }
  const clients = new Map<Room, Set<Client>>()
  function publish(code: string, room: Room, now: number) {
    for (const client of clients.get(room) ?? []) {
      const { socket, seat, inviteOrigin } = client
      if (socket.readyState !== WebSocket.OPEN) continue
      if (socket.bufferedAmount > 128000) {
        socket.terminate()
        continue
      }
      const frame: Frame = {
        lobby: { code, me: seat, host: room.host, members: room.members, config: room.config, inviteOrigin },
        game: room.view(seat, now),
      }
      const json = JSON.stringify(frame)
      if (client.last !== json) {
        socket.send(json)
        client.last = json
      }
    }
  }
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/auction-ws') return
    const origin = req.headers.origin
    if (origin !== 'http://' + req.headers.host && origin !== 'https://' + req.headers.host)
      return socket.destroy()
    ws.handleUpgrade(req, socket, head, (socket) => {
      let room: Room | undefined
      let code = ''
      const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(origin)
      const client: Client = {
        socket,
        seat: -1,
        inviteOrigin: local ? lanOrigin : undefined,
        alive: true,
        last: '',
      }
      let windowStart = performance.now(),
        count = 0
      const idle = setTimeout(() => {
        if (!room) socket.close()
      }, 10000)
      socket.on('error', () => socket.terminate())
      socket.on('pong', () => {
        client.alive = true
      })
      socket.on('message', (raw) => {
        const now = performance.now()
        if (now - windowStart > 1000) {
          windowStart = now
          count = 0
        }
        if (++count > 24) return
        let a: Request
        try {
          a = JSON.parse(raw.toString())
        } catch {
          return
        }
        if (!a || typeof a !== 'object') return
        if (!room) {
          try {
            if (a.type !== 'CREATE' && a.type !== 'JOIN') return
            const name = typeof a.name === 'string' ? a.name.trim() : ''
            if (!/^[\p{L}\d _-]{1,12}$/u.test(name))
              throw new Error('Use 1–12 letters, numbers, spaces, _ or -.')
            if (/^(you|vex|mira|gus|ace)$/i.test(name)) throw new Error('Reserved bidder name. Pick another.')
            if (a.type === 'CREATE') {
              do {
                code = newCode()
              } while (rooms.has(code))
            } else code = String(a.code).toUpperCase()
            const found = a.type === 'CREATE' ? new Room() : rooms.get(code)
            if (!found) throw new Error('Room not found. Check the code and try again.')
            client.seat = found.add(name, a.config)
            room = found
            rooms.set(code, room)
            if (!clients.has(room)) clients.set(room, new Set())
            clients.get(room)!.add(client)
            publish(code, room, now)
          } catch (e) {
            socket.send(JSON.stringify({ error: (e as Error).message }))
            socket.close()
          }
        } else {
          room.advance(now)
          room.act(client.seat, a, now)
          publish(code, room, now)
        }
      })
      socket.on('close', () => {
        clearTimeout(idle)
        if (!room) return
        const now = performance.now()
        clients.get(room)?.delete(client)
        room.remove(client.seat, now)
        if (!room.members.length) {
          rooms.delete(code)
          clients.delete(room)
        } else publish(code, room, now)
      })
    })
  })
  const timer = setInterval(() => {
    const now = performance.now()
    for (const [code, room] of rooms) if (room.advance(now)) publish(code, room, now)
  }, 80)
  const ping = setInterval(() => {
    for (const group of clients.values())
      for (const c of group) {
        if (!c.alive) c.socket.terminate()
        else {
          c.alive = false
          c.socket.ping()
        }
      }
  }, 10000)
  server.once('close', () => {
    clearInterval(timer)
    clearInterval(ping)
    ws.close()
  })
}
