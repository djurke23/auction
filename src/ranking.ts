import { result, type State } from './game'
import { score, standings, team } from './rules'

export type Stats = { xp: number; games: number; wins: number; best: number; won: number; gain: number }
export type Bidder = Stats & {
  style?: number
  coins?: number
  cups?: number
  handle: string
  look: number
  place: number
}
export type Account = { signed: boolean; linked: boolean; profile: Bidder | null }
export type Ranked = Bidder & { starred: number; mine: number }
export const metrics = { xp: 'XP', wins: 'Wins', best: 'Best profit' }
export type Metric = keyof typeof metrics
export function rank(xp: number) {
  const level = 1 + Math.floor(xp / 200)
  const title = ['Rookie', 'Dealer', 'High Roller', 'Tycoon', 'Kingpin'][
    Math.min(4, Math.floor((level - 1) / 3))
  ]
  return title + ' · Lv ' + level
}

export function reward(s: State, seat: number) {
  const final = s.phase === 'GAME_OVER'
  const bought = !final && team(s, seat, s.leader)
  const best = bought ? Math.max(0, result(s).net) : 0
  const [first, second] = standings(s)
  const win = final && team(s, seat, first) && score(s, first) > score(s, second)
  const gain = final ? (win ? 100 : 25) : best ? 35 : 10
  return { gain, best, won: Number(bought), games: Number(final), wins: Number(win) }
}
