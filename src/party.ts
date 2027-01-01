export const missions = [
  'Broker · Buy at a profit',
  'Ghost · Pass before the gavel',
  'Shark · Bid twice',
  'Collector · Win this lot',
  'Scout · Inspect and pass',
  'High roller · Bid $500+',
  'Hustler · Get outbid',
  'Closer · Buy under $400',
]
export const edicts = ['Rush', 'High stakes', 'Mythic', 'No tools']
export const attacks = [
  'Reverse',
  'Blackout',
  'Pickpocket',
  'Fake bid',
  'Mirror',
  'Second chance',
  'Call bluff',
]
export const noises = ['Cash', 'Buzzer', 'Boom', 'Suspense']
export const titles = [
  'Financial Genius',
  'The Rat',
  'Capitalist Pig',
  'Professional Coward',
  'Terror Magnet',
  'Oscar Winner',
  'Biggest Rat',
  'Speedrun Bankruptcy',
  '400 IQ',
  'Tycoon',
]
export type RecordBook = number[]
export type PartyView = {
  mission?: number
  fuse?: number
  cooldown: number
  paired?: number
  requests: number[]
  steal: boolean
  dirty: boolean
  claims: number[]
  used?: string
  reversed: boolean
  dark: boolean
  news: string
  effects: string[]
  sound?: { id: number; seat: number; index: number }
}
export function honours(book: RecordBook[]) {
  return titles.flatMap((title, j) => {
    const max = Math.max(0, ...book.map((row) => row[j] ?? 0))
    return max ? [{ title, winners: book.flatMap((row, i) => (row[j] === max ? [i] : [])) }] : []
  })
}
