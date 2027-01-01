import type { Clue } from './bidders'
export const cards = [
  'Reverse',
  'Freeze',
  'Time Machine',
  'Bodyguard',
  'Bankruptcy',
  'Fake Explosion',
  'X-Ray Vision',
  'Pick a Pocket',
  'Copycat',
  'Phoenix',
]
export const events = [
  'Police Raid',
  'Power Outage',
  'Money Rain',
  'Double Trouble',
  'Bomb Swap',
  'Mirror World',
  'Thief',
  'Lucky Seven',
  'Last Second',
  'Haunted Crate',
]
export const contracts = ['Pay to pass', 'Buy clue', 'Share profit', 'Buy for me', 'Resell crate']
export const voices = ['Gentleman', 'Toxic', 'Comedian', 'Mafia Boss', 'Demon', 'Balkan']
export type SixMove = {
  type: 'SIX'
  round: number
  op: string
  to?: number
  n?: number
  amount?: number
  trust?: boolean
}
export type Offer6 = { from: number; to: number; kind: number; amount: number; trust: boolean; id: number }
export type SixView = {
  hand: number[]
  frozen: boolean
  flash: boolean
  scan?: string
  guard: boolean
  safe: boolean
  news: string
  hint?: Clue
  log: string[]
  offers: Offer6[]
  signed?: Offer6
  betray: boolean
  closing: number
  role: string
  target: number
  vote: number
  pot: number
  boxes: number[]
  picker: boolean
  event?: number
  left: number
  collected: number
  next: number
  peek?: string
}
