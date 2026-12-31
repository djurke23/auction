import type { Item, Sound } from './items'

// Family silhouette, characteristic sound, smell, reaction and unmodified appraisal.
const families: [string, string, Sound, string, string, number][] = [
  [
    'Field Radio',
    'M12 34H88V80H12ZM18 34L32 12H68L82 34M23 45H51V70H23ZM60 44H80V52H60Z',
    'hum',
    'Warm bakelite',
    'Broadcasting your bank balance live.',
    280,
  ],
  [
    'Camera',
    'M8 31H29L34 20H66L71 31H92V80H8ZM50 38A17 17 0 1 0 51 38Z',
    'metal',
    'Fresh film',
    'Smile. You paid for the picture.',
    690,
  ],
  [
    'Briefcase',
    'M8 31H32V17H68V31H92V81H8ZM37 31H63V22H37ZM10 48H90V54H10Z',
    'thump',
    'Old leather',
    'Important business. Questionable contents.',
    330,
  ],
  [
    'Lantern',
    'M30 22Q50 -8 70 22L83 37H70V74L82 87H18L30 74V37H17ZM38 40H62V72H38Z',
    'hum',
    'Lamp oil',
    'The brightest thing at this table.',
    190,
  ],
  [
    'Vinyl',
    'M50 6A44 44 0 1 1 49 6ZM50 30A20 20 0 1 0 51 30Z',
    'scratch',
    'Dusty cardboard',
    'A broken record. Again.',
    125,
  ],
  [
    'Elixir',
    'M36 10H64V21H59V38Q96 57 80 87H20Q4 57 41 38V21H36Z',
    'slosh',
    'Wild mint',
    'Do not drink your investment.',
    -90,
  ],
  [
    'Rocket',
    'M50 4L67 26V55L86 84L62 74H38L14 84L33 55V26ZM50 32A8 8 0 1 1 49 32Z',
    'hum',
    'Ozone',
    'To the moon. Eventually.',
    590,
  ],
  [
    'Shield',
    'M50 5L86 19V55Q78 77 50 94Q22 77 14 55V19ZM50 23L62 46L50 69L38 46Z',
    'metal',
    'Cold metal',
    'No protection against overbidding.',
    420,
  ],
  [
    'Telescope',
    'M8 31L73 12L82 35L49 45L74 89H62L43 54L28 89H16L35 48L14 54Z',
    'chime',
    'Polished brass',
    'You saw this coming.',
    820,
  ],
  [
    'Strongbox',
    'M13 12H87V88H13ZM22 23H78V77H22ZM50 35A15 15 0 1 0 51 35Z',
    'thump',
    'Steel and grease',
    'The combination costs extra.',
    730,
  ],
  [
    'Chess Rook',
    'M24 10H36V24H44V10H56V24H64V10H76V36H66L73 75H83V89H17V75H27L34 36H24Z',
    'thump',
    'Cedar shavings',
    'Checkmate or check please?',
    310,
  ],
  [
    'Cactus',
    'M41 58V16Q50 3 59 16V40Q70 40 70 23H81Q85 50 59 52V66H78L70 91H30L22 66H41Q15 66 17 32H28Q27 54 41 58Z',
    'rustle',
    'Dry soil',
    'A very prickly purchase.',
    -70,
  ],
  [
    'Hourglass',
    'M22 8H78V19L56 49L78 81V92H22V81L44 49L22 19ZM36 21H64L50 41Z',
    'rustle',
    'Fine sand',
    'Time is money. Mostly time.',
    540,
  ],
  [
    'Guitar',
    'M49 6H62L57 46Q80 44 69 63Q90 86 49 94Q9 89 29 63Q20 43 44 46ZM49 58A7 7 0 1 1 48 58Z',
    'chime',
    'Pine and varnish',
    'Six strings and a very sore wallet.',
    750,
  ],
]
const editions: [string, number, number][] = [
  ['Rusted', 0xa04c29, -0.26],
  ['Ivory', 0xffe7ae, 0.56],
  ['Jade', 0x1ed29e, 0.83],
  ['Cobalt', 0x2570ec, 1.1],
  ['Ruby', 0xc12451, 1.35],
  ['Gilded', 0xf9ab24, 1.8],
]
const hints = [
  'M12 31H20L31 12H69L80 31H73L65 18H35L27 31Z',
  'M8 31H29L34 20H66L71 31H92V34H8Z',
  'M8 31H32V17H68V31H92V34H8ZM37 31H63V22H37Z',
  'M30 22Q50 -8 70 22L80 34H20Z',
  'M9 34Q50 -22 91 34Z',
  'M36 10H64V21H59V34H41V21H36Z',
  'M50 4L67 26V34H33V26Z',
  'M50 5L86 19V34H14V19Z',
  'M8 31L73 12L82 34H8Z',
  'M13 12H87V33H78V23H22V33H13Z',
  'M24 10H36V24H44V10H56V24H64V10H76V33H24Z',
  'M41 33V16Q50 3 59 16V33ZM70 33V23H81V33Z',
  'M22 8H78V19L68 33H32L22 19ZM36 21H64L56 33H44Z',
  'M49 6H62L59 33H46Z',
]
export const variants = new Map<string, { family: number; edition: number; paint: number }>()
export const collectibles: Item[] = families.flatMap(
  ([label, icon, soundClue, scent, reaction, price], family) =>
    editions.map(([prefix, paint, multiplier], edition) => {
      const name = prefix + ' ' + label
      variants.set(name, { family, edition, paint })
      const actualValue = Math.round((edition === 0 ? -Math.abs(price) * 0.26 : price * multiplier) / 5) * 5
      return {
        name,
        actualValue,
        icon,
        shadowSilhouette: hints[family],
        soundClue,
        weight: family === 0 || family === 6 ? 'Vibrating' : family % 3 === 0 ? 'Heavy' : 'Light',
        smellOrVibeClue:
          edition === 0 ? 'Flaking rust' : edition === 5 ? 'Gold polish and ' + scent.toLowerCase() : scent,
        revealColor: '#' + paint.toString(16).padStart(6, '0'),
        revealReaction: reaction,
        explodes: false,
      }
    }),
)
