import { CanvasTexture, SRGBColorSpace } from 'three'

function canvas(w: number, h: number) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  return surface.getContext('2d')!
}
function texture(ctx: CanvasRenderingContext2D) {
  const map = new CanvasTexture(ctx.canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}
function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

// Draw the planks once, including seams, beveled edges, knots and split fibers.
export function wood(rows: number, seed: number) {
  const w = 1024,
    h = rows * 132,
    c = canvas(w, h),
    r = random(seed)
  for (let i = 0; i < rows; i++) {
    const y = i * 132
    c.save()
    c.translate(0, y)
    c.beginPath()
    c.rect(0, 0, w, 132)
    c.clip()
    const bg = c.createLinearGradient(0, 0, 0, 132)
    for (const [j, col] of [
      '#2b1207',
      '#ffc16b',
      '#bd692d',
      '#a85723',
      '#b86527',
      '#773714',
      '#361404',
    ].entries())
      bg.addColorStop([0, 0.023, 0.065, 0.48, 0.79, 0.95, 1][j], col)
    c.fillStyle = bg
    c.fillRect(0, 0, w, 132)
    c.fillStyle = 'rgba(47,10,3,' + r() * 0.26 + ')'
    c.fillRect(0, 0, w, 132)
    const x = 90 + r() * 844,
      k = 30 + r() * 70
    for (let j = 0; j < 680; j++) {
      const y0 = r() * 155 - 10,
        x0 = r() * 1350 - 330,
        len = 5 + r() ** 3 * 680
      c.beginPath()
      for (let a = 0; a <= len + 6; a += 6) {
        const b = x0 + a
        const bulge = 24 * Math.exp(-(((x - b) / 76) ** 2) - ((y0 - k) / 42) ** 2) * Math.tanh((y0 - k) / 5)
        c.lineTo(
          b,
          y0 + bulge + Math.sin(b / 60 + i + y0 / 17) * 2 + Math.sin(b / 130 + i + y0 / 35) * 5 + r() * 1.3,
        )
      }
      c.lineWidth = 0.5 + r() ** 5 * 4
      c.globalAlpha = r() * 0.35
      c.strokeStyle = r() > 0.34 ? '#361207' : '#ffcc6c'
      c.stroke()
    }
    for (let j = 0; j < 4; j++) {
      c.beginPath()
      c.ellipse(x, k, 30 - j * 7, 11 - j * 2, 0.06, 0, Math.PI * 2)
      c.strokeStyle = '#502006'
      c.lineWidth = 2
      c.globalAlpha = 0.53
      c.stroke()
    }
    c.globalAlpha = 1
    c.fillStyle = '#2a130a'
    c.fillRect(0, 129, w, 3)
    c.restore()
  }
  for (let j = 0; j < 32000; j++) {
    c.fillStyle = r() > 0.55 ? '#ffdc933b' : '#1807044d'
    c.fillRect(r() * w, r() * h, r() * 4, r() * 2)
  }
  const shade = c.createLinearGradient(0, 0, w, 0)
  shade.addColorStop(0, '#100705c4')
  shade.addColorStop(0.23, '#19050000')
  shade.addColorStop(0.77, '#19050000')
  shade.addColorStop(1, '#100705b5')
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
  const shadow = c.createLinearGradient(0, 0, 0, h)
  shadow.addColorStop(0, '#27130475')
  shadow.addColorStop(0.12, '#27130400')
  shadow.addColorStop(0.68, '#27130400')
  shadow.addColorStop(1, '#1809028f')
  c.fillStyle = shadow
  c.fillRect(0, 0, w, h)
  return texture(c)
}

export function mark(side: boolean) {
  const c = canvas(512, 512),
    r = random(190)
  c.fillStyle = '#ffe6ae'
  c.strokeStyle = c.fillStyle
  if (side) {
    c.lineWidth = 15
    c.strokeRect(98, 98, 316, 316)
    for (const x of [195, 317]) {
      c.fillRect(x - 18, 192, 36, 134)
      c.beginPath()
      c.moveTo(x, 126)
      c.lineTo(x - 55, 216)
      c.lineTo(x + 55, 216)
      c.fill()
    }
    c.fillRect(141, 344, 230, 25)
  } else {
    const p = new Path2D(
      'M87 166 Q87 27 257 27 Q412 27 412 152 C412 263 298 267 298 356 H203 C201 242 313 227 313 156 Q313 107 253 107 Q188 107 188 166Z M199 390H300V483H199Z',
    )
    c.shadowColor = '#361101'
    c.shadowBlur = 12
    c.shadowOffsetY = 9
    c.fill(p)
  }
  c.shadowBlur = 0
  c.shadowOffsetY = 0
  c.globalCompositeOperation = 'destination-out'
  for (let j = 0; j < 2500; j++) {
    c.globalAlpha = r()
    c.fillRect(r() * 512, r() * 512, r() ** 3 * 17, r() * 5)
  }
  return texture(c)
}

export function ticket(round: number) {
  const c = canvas(256, 400)
  const bg = c.createLinearGradient(0, 0, 256, 400)
  bg.addColorStop(0, '#b88b47')
  bg.addColorStop(0.4, '#ffdf9b')
  bg.addColorStop(1, '#dfae6d')
  c.fillStyle = bg
  c.fill(new Path2D('M0 70L63 6H193L256 70V398H0Z'))
  c.lineWidth = 6
  c.strokeStyle = c.fillStyle = '#412510'
  c.beginPath()
  c.arc(128, 54, 21, 0, 2 * Math.PI)
  c.stroke()
  c.beginPath()
  c.arc(128, 54, 12, 0, 2 * Math.PI)
  c.fill()
  c.textAlign = 'center'
  c.font = 'bold 54px sans-serif'
  c.fillText('LOT', 128, 147)
  c.font = '900 152px sans-serif'
  c.fillText('0' + round, 128, 291)
  for (let i = 0; i < 24; i++) c.fillRect(33 + i * 8, 315, i % 3 === 0 ? 7 : i % 2 ? 3 : 5, 48)
  return texture(c)
}
export function shadow() {
  const c = canvas(256, 256)
  const bg = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  bg.addColorStop(0, '#080402')
  bg.addColorStop(0.57, '#080402f0')
  bg.addColorStop(1, '#08040200')
  c.fillStyle = bg
  c.fillRect(0, 0, 256, 256)
  return texture(c)
}
