import type { Sound } from './items'
type Effect =
  | Sound
  | 'hover'
  | 'click'
  | 'creak'
  | 'gavel'
  | 'heartbeat'
  | 'breath'
  | 'win'
  | 'bust'
  | 'launch'
  | 'boom'
  | 'scan'
  | 'clock'
class Synth {
  ctx?: AudioContext
  bus?: GainNode
  noise?: AudioBuffer
  muted = false
  volume = 0.6
  unlock() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.bus = c.createGain()
      const compressor = c.createDynamicsCompressor()
      this.bus.connect(compressor).connect(c.destination)
      this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.level()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  level() {
    if (this.bus && this.ctx)
      this.bus.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.01)
  }
  play(effect: Effect, boost = 1) {
    const c = this.ctx,
      b = this.bus
    if (!c || !b || this.muted) return
    const note = (
      hz: number,
      to: number,
      len: number,
      vol: number,
      delay = 0,
      type: OscillatorType | 'noise' = 'sine',
      attack = 0.005,
    ) => {
      const t = c.currentTime + delay,
        g = c.createGain()
      let source: AudioScheduledSourceNode, f: AudioParam
      if (type === 'noise') {
        const n = c.createBufferSource(),
          filter = c.createBiquadFilter()
        n.buffer = this.noise!
        filter.type = 'bandpass'
        filter.Q.value = 1.15
        n.connect(filter).connect(g)
        source = n
        f = filter.frequency
      } else {
        const o = c.createOscillator()
        o.type = type
        o.connect(g)
        source = o
        f = o.frequency
      }
      f.setValueAtTime(hz, t)
      f.exponentialRampToValueAtTime(to, t + len)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(vol * boost, t + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      g.connect(b)
      source.start(t)
      source.stop(t + len + 0.02)
      source.onended = () => {
        source.disconnect()
        g.disconnect()
      }
    }
    switch (effect) {
      case 'hover':
        note(510, 690, 0.062, 0.055)
        break
      case 'click':
        note(320, 85, 0.12, 0.24, 0, 'triangle')
        note(3200, 1750, 0.06, 0.24, 0, 'noise')
        break
      case 'scan':
        note(380, 1740, 0.39, 0.13)
        note(650, 3600, 0.5, 0.22, 0, 'noise')
        break
      case 'tick':
      case 'clock':
        for (let i = 0; i < (effect === 'tick' ? 4 : 1); i++) {
          note(930 - (i % 2) * 270, 330, 0.12, 0.19, 0.41 * i, 'triangle')
          note(1550, 660, 0.13, 0.33, 0.41 * i, 'noise')
        }
        break
      case 'metal':
      case 'chime':
        for (let i = 0; i < 3; i++)
          [1, 2.73, 4.1].forEach((m, j) => {
            const h = (effect === 'metal' ? 690 : 1180) * m * (1 + i * 0.18)
            note(h, h * 0.99, effect === 'metal' ? 0.41 : 1, 0.18 / (j + 1), i * 0.22)
          })
        break
      case 'rustle':
      case 'scratch':
        for (let i = 0; i < 7; i++)
          note(1000 + 300 * (i % 3), effect === 'scratch' ? 6500 : 2700, 0.27, 0.22, 0.17 * i, 'noise', 0.08)
        break
      case 'thump':
        note(160, 42, 1, 0.6)
        note(480, 75, 0.55, 0.7, 0, 'noise')
        break
      case 'quiet':
        note(560, 220, 1.6, 0.04, 0, 'noise', 0.45)
        break
      case 'hum':
        note(110, 110, 1.7, 0.23, 0, 'triangle', 0.26)
        note(114, 108, 1.6, 0.19, 0, 'sine', 0.3)
        break
      case 'slosh':
        for (let i = 0; i < 16; i++) note(210 + Math.random() * 310, 820, 0.16, 0.09, 0.08 * i)
        note(960, 370, 1.6, 0.27, 0, 'noise', 0.54)
        break
      case 'breath':
        note(330, 1100, 1.24, 0.29, 0, 'noise', 0.65)
        note(850, 230, 1.52, 0.35, 1, 'noise', 0.36)
        break
      case 'heartbeat':
        note(98, 39, 0.18, 0.4)
        note(84, 33, 0.14, 0.22, 0.13)
        break
      case 'gavel':
        note(1100, 140, 0.32, 1, 0, 'noise')
        note(210, 65, 0.57, 0.69, 0, 'triangle')
        note(800, 125, 0.36, 0.42, 0.095, 'noise')
        break
      case 'creak':
        for (let i = 0; i < 25; i++) note(112 + i * 7, 85 + i * 6, 0.18, 0.095, 0.06 * i, 'sawtooth')
        note(340, 1200, 1.5, 0.53, 0, 'noise', 1.31)
        break
      case 'win':
        note(4200, 900, 0.38, 0.5, 0, 'noise')
        note(1046, 1046, 0.57, 0.24)
        note(1568, 1568, 1.65, 0.27, 0.13)
        note(3136, 3136, 1.25, 0.1, 0.13)
        break
      case 'bust':
        note(170, 130, 0.32, 0.2, 0, 'sawtooth')
        note(135, 58, 0.88, 0.24, 0.28, 'sawtooth')
        break
      case 'launch':
        note(92, 32, 0.7, 0.58)
        note(240, 3600, 0.66, 0.52, 0.025, 'noise', 0.18)
        note(1200, 265, 0.5, 0.26, 0.205, 'noise')
        break
      case 'boom':
        note(220, 30, 1.9, 1)
        note(4100, 57, 2.7, 1.8, 0, 'noise')
        note(150, 31, 2, 1.8, 0.12, 'noise', 0.21)
    }
  }
}
export const audio = new Synth()
