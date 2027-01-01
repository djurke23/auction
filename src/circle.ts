export type ChatLine = { by: string; text: string; at: number }
export type Club = {
  name: string
  logo: string
  code: string
  members: string[]
  chat: ChatLine[]
  joined: Record<string, number>
}
export type CircleData = {
  name: string
  friends: string[]
  clan?: Club
  crew?: Club
  wars: { name: string; logo: string; points: number }[]
  rival?: { items: number[]; chat: ChatLine[]; games: number; stats: number[][] }
  gear: number[]
}
export const logos = ['♛', '🐍', '🦇', '☠', '🎲', '⚡', '🦊', '💎']
