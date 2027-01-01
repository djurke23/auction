import { Crown, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Look } from './Profile'
import { money, type State } from './game'
import { score, sudden } from './rules'
import { language } from './lang/text'

type Finish = { s: State; order: number[] }
function place({ s, order }: Finish, i: number) {
  return order.findIndex((k) => score(s, k) === score(s, i)) + 1
}
export function Podium({ s, order }: Finish) {
  return (
    <div className="podium6" aria-hidden>
      {order.slice(0, 3).map((i, k) => (
        <div key={i} style={{ order: [1, 0, 2][k], animationDelay: [280, 140, 0][k] + 'ms' }}>
          {place({ s, order }, i) === 1 && <Crown size={18} />}
          <Look value={s.looks[i]} />
          <b>#{place({ s, order }, i)}</b>
        </div>
      ))}
    </div>
  )
}
export function Story({ s, order, names }: Finish & { names: string[] }) {
  const [error, fail] = useState(false)
  async function save() {
    fail(false)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1920
      const c = canvas.getContext('2d')!
      const gold = '#ffc558',
        white = '#fff3d9'
      const g = c.createRadialGradient(540, 510, 0, 540, 510, 1360)
      g.addColorStop(0, '#59341b')
      g.addColorStop(0.5, '#19131a')
      g.addColorStop(1, '#08070b')
      c.fillStyle = g
      c.fillRect(0, 0, 1080, 1920)
      c.strokeStyle = '#cb9256'
      c.lineWidth = 3
      c.strokeRect(42, 48, 996, 1824)
      const label = (
        value: string,
        y: number,
        size: number,
        color = white,
        x = 540,
        align: CanvasTextAlign = 'center',
        width = 920,
      ) => {
        c.textAlign = align
        c.font = '800 ' + size + 'px "Barlow Condensed",sans-serif'
        c.fillStyle = color
        c.fillText(value, x, y, width)
      }
      label('S I L E N T   A U C T I O N', 190, 65, gold)
      label(s.mode + '   /   ' + s.venue, 272, 52)
      label(
        order
          .filter((i) => place({ s, order }, i) === 1)
          .map((i) => names[i])
          .join(' + '),
        492,
        143,
      )
      label(language === 'sr' ? 'POBEDNICI   /   #1' : 'WINNERS   /   #1', 576, 44, '#8effda')
      for (const [k, i] of order.entries()) {
        const y = 755 + k * 115
        const rank = place({ s, order }, i)
        c.fillStyle = rank === 1 ? '#ffb92833' : '#ffffff0c'
        c.fillRect(95, y - 70, 890, 98)
        label('#' + rank, y, 47, gold, 138, 'left')
        label(names[i], y, 53, white, 252, 'left', 390)
        const value = score(s, i)
        label(
          value === -Infinity
            ? 'OUT'
            : sudden(s)
              ? s.elimination[i]
                ? 'R' + s.elimination[i]
                : '★'
              : money(value),
          y,
          52,
          gold,
          942,
          'right',
          284,
        )
      }
      label('06   /   BETRAYAL', 1785, 45, gold)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
      if (!blob) throw Error()
      const file = new File([blob], 'Silent-Auction.png', { type: blob.type })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return
        } catch (e) {
          if ((e as Error).name === 'AbortError') return
        }
      }
      const a = document.createElement('a')
      a.download = file.name
      a.href = URL.createObjectURL(blob)
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 15000)
    } catch {
      fail(true)
    }
  }
  return (
    <button className="story6" onClick={save}>
      <Share2 size={16} />
      {error ? 'Try again' : 'Share results'} · 9:16
    </button>
  )
}
