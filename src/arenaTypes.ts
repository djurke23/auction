export type Cup = { names: string[]; size: number; code: string; winners: Record<string, string> }
export type Feed = {
  comments?: import('./circle').ChatLine[]
  names: string[]
  looks: number[]
  cash?: number[]
  round?: number
  phase: string
  price?: number
  time?: number
  leader: number | null
  item?: string
  net: number
  humans: number[]
  voting: boolean
  eligible: boolean
  votes: number[]
  mine?: number
}
export type Contact = {
  handle: string
  online: number
  look: number
  accepted: number
  incoming: number
  invite?: string
}
export type Watch = 'watch' | 'stream'
