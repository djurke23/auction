import { sounds, type Sound } from './items'

export const names = ['You', 'Vex', 'Mira', 'Gus']
export type Clue = { kind: 'Audio'; value: Sound } | { kind: 'Scent' | 'Shadow'; value: string }
export type Message = { seat: number; text: string }
export type PublicBid = { seat: number; cash: number; price: number; leader: number | null; time: number }
export type Decision = { raise: number; line?: string }

// A remote seat can receive just this interface's inputs and submit the same decisions.
export interface Bidder {
  speak(seat: number, clue: Clue, r: number): string
  decide(table: PublicBid, clue: Clue, r: number): Decision
}
function estimate(clue: Clue) {
  if (clue.kind === 'Audio')
    return {
      tick: 520,
      metal: 350,
      rustle: 370,
      thump: 480,
      hum: 320,
      quiet: 110,
      scratch: 210,
      chime: 790,
      slosh: 350,
    }[clue.value]
  if (clue.kind === 'Scent')
    return /burnt|concrete|wet fur|rust|sawdust|grease/i.test(clue.value)
      ? 125
      : /leather|metal|incense|brass|wine/i.test(clue.value)
        ? 670
        : 375
  // Only the visible silhouette path is available, never the item's price.
  return clue.value.includes('L50 12') || clue.value.includes('L70 25') ? 800 : 360
}
const comments = [
  [''],
  [
    'I’m taking this one.',
    'You sure you can afford it?',
    'Raise it. I dare you.',
    'Easy money.',
    'Don’t even think about it.',
  ],
  [
    'Something feels off...',
    'I’m watching the bids.',
    'The odds look decent.',
    'Let’s see who blinks first.',
    'I’ve seen this trick before.',
  ],
  [
    'I got a good feeling!',
    'My lucky socks are on.',
    'Looks like rent money!',
    'What could go wrong?',
    'My wallet says yes.',
  ],
]
export const localBidder: Bidder = {
  speak(seat, c, r) {
    const hint =
      c.kind === 'Audio'
        ? sounds[c.value]
        : c.kind === 'Scent'
          ? c.value
          : estimate(c) > 600
            ? 'That shape looks pricey'
            : 'Weird shadow in there'
    if (r < 0.34)
      return ['', 'I smell smoke. Back off.', 'Sounds pretty empty to me.', 'I swear I saw gold!'][seat]
    if (r < 0.72) return hint + ['', '. Mine.', '...', '!'][seat]
    return comments[seat][Math.floor((r - 0.72) * 17.85)]
  },
  decide({ seat, cash, price, leader, time }, c, r) {
    // Read only the public bid and our one clue. Mira discounts risk, Vex follows competition.
    const rivals = leader !== null && leader !== seat
    const worth = estimate(c) + (rivals ? Math.min(price, 650) * [0, 0.18, 0.06, 0.12][seat] : 0)
    const cap = [0, worth * 0.85 + 140 + r * 200, worth * 0.8 + r * 75, worth * 0.38 + r ** 2 * 810][seat]
    const step = leader === null ? 0 : seat === 1 && r > 0.64 ? 100 : seat === 3 && r > 0.86 ? 250 : 50
    const raise = Math.min(price + step, cash)
    if (raise > cap || raise < price || (leader !== null && raise === price)) {
      return { raise: 0, line: ['', 'Keep the junk.', 'Too rich for me.', 'I like eating this week.'][seat] }
    }
    return {
      raise,
      line:
        time < 3400
          ? 'Last second steal!'
          : r > 0.52
            ? ['', 'Try to keep up.', 'Worth the risk.', 'Fortune favors the broke!'][seat]
            : undefined,
    }
  },
}
