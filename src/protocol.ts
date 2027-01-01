import type { Settings, Mode, Venue } from './rules'
import type { State, Tool } from './game'

export type Member = {
  votes?: number
  vote?: { mode: Mode; venue: Venue }
  gear?: number[]
  seat: number
  name: string
  look?: number
  ready: boolean
}
export type Lobby = {
  code: string
  host: number
  me: number
  members: Member[]
  watch?: import('./arenaTypes').Watch
  pool?: string
  target?: number
  inviteOrigin?: string
  config?: Settings
}
export type Frame = { lobby: Lobby; game: State | null } | { error: string }
export type Request =
  | import('./season').SixMove
  | { type: 'HOST' | 'KICK'; target: number }
  | {
      type: 'CREATE' | 'JOIN'
      key?: string
      resume?: boolean
      name: string
      code: string
      config?: Settings
      solo?: boolean
      ranked?: boolean
      watch?: import('./arenaTypes').Watch
      pool?: string
    }
  | { type: 'VOTE'; mode: Mode; venue: Venue }
  | { type: 'TOGGLE' | 'BEGIN' }
  | ({ round: number } & (
      | { type: 'PASS' | 'START' | 'NEXT' | 'NEXT_END' | 'RESTART' }
      | { type: 'BID'; amount: number }
      | { type: 'USE'; tool: Tool }
      | { type: 'PARTY'; move: string; target: number }
      | { type: 'FAKE'; target: number }
      | { type: 'SAY'; phrase: number }
      | { type: 'BUY'; kind: number; target: number }
      | { type: 'LOAN' }
      | { type: 'REACT'; face: number }
      | { type: 'VOICE'; signal: string; to?: number }
    ))

export const phrases = [
  'I hear ticking…',
  'Smells like money!',
  'You can have it.',
  'All bluff.',
  'I saw gold!',
  'Raise it. I dare you.',
]
