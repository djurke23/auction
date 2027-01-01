import { items } from './items'
import type { Stats } from './ranking'

export const dayOf = (n: number) => Math.floor(n / 86400000)
export const seasonOf = (n: number) => new Date(n).getUTCFullYear() * 12 + new Date(n).getUTCMonth()
export const wheel = [25, 100, 40, 75, 200, 50, 125, 30]
export const styles = [
  ['House standard', 'Classic', '#ffe2a0', 0],
  ['Night fox', 'Mask', '#ff596d', 150],
  ['Polar ghost', 'Skin', '#75f2ff', 200],
  ['Solar flare', 'Aura', '#ff9e45', 240],
  ['Black orchid', 'Mask', '#d899ff', 330],
  ['Venom', 'Skin', '#b5fe61', 390],
  ['Royal flush', 'Aura', '#f9d374', 550],
  ['Neon noir', 'Skin', '#fa79e6', 0],
  ['Cold blood', 'Mask', '#51f7d0', 0],
  ['Eclipse', 'Aura', '#a191ff', 0],
  ['Firebrand', 'Mask', '#ff7748', 0],
  ['Molten steel', 'Skin', '#f99c59', 0],
  ['Spectre', 'Mask', '#68ffe0', 0],
  ['Aurora', 'Aura', '#94faff', 480],
  ['Blood moon', 'Aura', '#ff4c5d', 480],
  ['Phantom fire', 'Aura', '#c577ff', 750],
  ['Ocean storm', 'Aura', '#37edda', 750],
] as const
export const limited = (season: number) => 13 + (season % 2)
export const recipes: Record<number, number> = { 11: 3, 12: 6 }
export const resale = (id: number) => Math.max(5, Math.round(items[id].actualValue / 25))
export type Offer = {
  id: string
  offer: number
  want: number
  handle: string
  incoming: number
  expires: number
}
export const slots = ['Gavel', 'Gloves', 'Chair', 'Pet', 'Banner', 'Entrance', 'Burst', 'Bid trail']
export const pieces = slots.flatMap((slot, i) =>
  ['Solar', 'Arctic', 'Ruby'].map((edition, j) => ({
    id: i * 3 + j + 1,
    slot: i,
    label: edition + ' ' + slot,
    color: ['#ffb91c', '#40ecff', '#ef4e76'][j],
  })),
)
export type League = { rows: { name: string; games: number; wins: number; points: number }[]; tasks: Task[] }
export type Vault = {
  streak?: number
  lastLogin?: number
  collection?: number[]
  gear?: number[]
  claims?: string[]
  owned: number[]
  stamps: string[]
  spin: number
  sector: number
}
export type Wallet = Stats & {
  materials: number
  coins: number
  style: number
  loot: Record<string, number>
  day: number
  season: number
  points: number
  lots: number
  buys: number
  finishes: number
  cups: number
  vault: Vault
}
export type Reward = { gear?: number; label: string; coins: number; style?: number; sector?: number }
export type Task = { label: string; have: number; goal: number; coins: number; style?: number; key: string }
export function goals(w: Wallet) {
  const daily: Task[] = [
    { label: 'Open three lots', have: w.lots, goal: 3, coins: 45, key: 'd' + w.day + 'a' },
    { label: 'Buy a crate', have: w.buys, goal: 1, coins: 60, key: 'd' + w.day + 'b' },
    { label: 'Finish a match', have: w.finishes, goal: 1, coins: 75, key: 'd' + w.day + 'c' },
  ]
  const badges: Task[] = [
    { label: 'First win', have: w.wins, goal: 1, coins: 100, key: 'a1' },
    { label: 'Make $500 on one lot', have: w.best, goal: 500, coins: 120, key: 'a2' },
    { label: 'Collect 8 different finds', have: Object.keys(w.loot).length, goal: 8, coins: 200, key: 'a3' },
    { label: 'Win 25 lots', have: w.won, goal: 25, coins: 250, key: 'a4' },
    { label: 'Finish 50 matches', have: w.games, goal: 50, coins: 500, key: 'a5' },
    { label: 'Win a tournament', have: w.cups, goal: 1, coins: 600, key: 'a6' },
  ]
  for (let i = 0; i < 5; i++) {
    const count = Array.from({ length: 10 }, (_, k) => k + i * 10 + 105).filter((j) => w.loot[j] > 0).length
    badges.push({
      key: 'set' + i,
      label: ['Workshop', 'Lost civilization', 'Arcade', 'Deep space', 'Curiosities'][i],
      coins: 300,
      have: count,
      goal: 10,
    })
  }
  const secret = w.loot[150] > 0 && w.loot[153] > 0
  badges.push({
    key: 'secret6',
    label: secret ? 'Key to the future' : '???',
    coins: 500,
    have: +secret,
    goal: 1,
  })
  const pass: Task[] = [50, 100, 175, 250, 350, 475, 625, 800, 1000, 1250].map((goal, i) => {
    const style = i === 4 || i === 9 ? 7 + (w.season % 2) * 2 + Number(i === 9) : undefined
    return {
      label: style ? styles[style][0] : 'Tier ' + (i + 1),
      style,
      goal,
      have: w.points,
      coins: style ? 0 : 50 + i * 15,
      key: 'p' + w.season + '-' + i,
    }
  })
  return { daily, badges, pass }
}
export function available(w: Wallet) {
  return (
    Number(w.vault.lastLogin !== w.day) +
    Number(w.vault.spin !== w.day) +
    Object.values(goals(w))
      .flat()
      .filter((g) => g.have >= g.goal && !w.vault.stamps.includes(g.key)).length
  )
}
