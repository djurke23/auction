import { cuts } from './silhouettes'
import type { Item, Sound } from './items'
export const sets = ['Workshop', 'Lost civilization', 'Arcade', 'Deep space', 'Curiosities']
const designs: [string, number, Sound, string][] = [
  ['Mining Hammer', 185, 'metal', 'Iron filings'],
  ['Pipe Wrench', 55, 'metal', 'Machine oil'],
  ['Bent Saw', -65, 'scratch', 'Sawdust'],
  ['Cordless Drill', 255, 'hum', 'Hot rubber'],
  ['Safety Helmet', 45, 'thump', 'Plastic'],
  ['Copper Spool', 320, 'rustle', 'Wire insulation'],
  ['Tool Chest', 480, 'metal', 'Metal polish'],
  ['Pressure Gauge', 135, 'tick', 'Steam'],
  ['Rusty Anvil', -60, 'thump', 'Flaking rust'],
  ['Oil Can', -90, 'slosh', 'Machine oil'],
  ['Sun Idol', 1100, 'chime', 'Incense'],
  ['Jade Amphora', 620, 'slosh', 'Dusty clay'],
  ['Temple Bell', 550, 'chime', 'Cold metal'],
  ['Spirit Mask', -250, 'hum', 'Incense'],
  ['Stone Tablet', 145, 'thump', 'Dry soil'],
  ['Pharaoh Bust', 960, 'rustle', 'Fine sand'],
  ['Sacred Scarab', 835, 'scratch', 'Dry soil'],
  ['Bronze Chalice', 470, 'metal', 'Old wine'],
  ['Ancient Coin', 730, 'metal', 'Cold metal'],
  ['Crystal Pyramid', 1250, 'chime', 'Ozone'],
  ['Flight Stick', 225, 'metal', 'Hot rubber'],
  ['Arcade Cabinet', 515, 'hum', 'Warm bakelite'],
  ['Pinball Machine', 750, 'chime', 'Warm bakelite'],
  ['Game Cartridge', 390, 'rustle', 'Plastic'],
  ['Dead Console', -175, 'quiet', 'Burnt wiring'],
  ['Headphones', 95, 'hum', 'Old leather'],
  ['Cassette Tape', 30, 'rustle', 'Plastic'],
  ['Racing Wheel', 275, 'thump', 'Hot rubber'],
  ['Neon Dice', -50, 'metal', 'Ozone'],
  ['Claw Machine', 810, 'hum', 'Wire insulation'],
  ['Lunar Rover', 1100, 'hum', 'Ozone'],
  ['Meteorite', -120, 'thump', 'Fine sand'],
  ['Space Helmet', 650, 'quiet', 'Ozone'],
  ['Solar Satellite', 980, 'hum', 'Cold metal'],
  ['Probe Dish', 380, 'metal', 'Cold metal'],
  ['Alien Egg', -400, 'scratch', 'Wet fur'],
  ['Moon Lander', 790, 'rustle', 'Fine sand'],
  ['Fusion Cell', 1500, 'hum', 'Ozone'],
  ['Mars Flag', 260, 'rustle', 'Dry soil'],
  ['Star Compass', 530, 'tick', 'Cold metal'],
  ['Tea Kettle', 115, 'slosh', 'Wild mint'],
  ['Pirate Hook', 290, 'metal', 'Old leather'],
  ['Music Box', 640, 'chime', 'Pine and varnish'],
  ['Fog Horn', -120, 'hum', 'Steel and grease'],
  ['Poison Apple', -250, 'quiet', 'Wild mint'],
  ['Crystal Ball', 999, 'hum', 'Incense'],
  ['Broken Anchor', -125, 'thump', 'Flaking rust'],
  ['Diving Bell', 305, 'slosh', 'Lamp oil'],
  ['Golden Key', 1200, 'chime', 'Polished brass'],
  ['Lucky Horseshoe', 345, 'metal', 'Dry soil'],
]
export const studio = new Map(designs.map(([name], i) => [name, i]))
export const artifacts: Item[] = designs.map(([name, actualValue, soundClue, smellOrVibeClue], i) => {
  const [icon, shadowSilhouette] = cuts[i]
  return {
    name,
    actualValue,
    soundClue,
    smellOrVibeClue,
    weight: soundClue === 'hum' ? 'Vibrating' : i % 2 ? 'Heavy' : 'Light',
    icon,
    shadowSilhouette,
    revealReaction:
      actualValue < 0
        ? 'Returns department closed.'
        : actualValue > 800
          ? 'Silas wants it back.'
          : 'Sold as seen.',
    revealColor: ['#ffae32', '#44f8cd', '#fc5381', '#67ceff', '#df97ff'][Math.floor(i / 10)],
    explodes: false,
  }
})
