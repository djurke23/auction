import { useEffect, useRef } from 'react'

// Launch from the projected opening, including in portrait mode. Position is integrated
// against real time, so a dropped frame never changes a particle's trajectory.
export function Burst({ boom, win, tint }: { boom: boolean; win: boolean; tint?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const context = canvas.getContext('2d')
    if (!context) return
    const ctx = context
    const stage = canvas.closest('main')!.querySelector('.stage')!.getBoundingClientRect()
    const originX = stage.x + stage.width * 0.5,
      originY = stage.y + stage.height * 0.46
    const scale = Math.min(stage.height, stage.width) / 540
    const dpr = Math.min(devicePixelRatio, 1.5)
    canvas.width = canvas.clientWidth * dpr
    canvas.height = canvas.clientHeight * dpr
    ctx.scale(dpr, dpr)
    ctx.translate(originX, originY)
    ctx.scale(scale, scale)
    const palette = tint
      ? [tint, '#fff9ed', tint, '#ffd171']
      : ['#ffb129', '#ffe6a1', '#ff6863', '#49dcb0', '#7ec8ff', '#be84ff']
    const pieces = Array.from({ length: win ? 125 : boom ? 98 : 39 }, (_, i) => {
      const angle = (Math.random() - 0.5) * (boom ? 5.5 : 2.53),
        speed = (win ? 390 : boom ? 480 : 165) + Math.random() * 400
      return {
        vx: Math.sin(angle) * speed,
        vy: -Math.cos(angle) * speed,
        spin: Math.random() * 17 + 5,
        delay: Math.random() * 0.14,
        life: (win ? 1.5 : 0.5) + Math.random() * 0.7,
        width: Math.random() * 6 + 4,
        color: palette[i % palette.length],
        coin: win && i % 4 === 0,
      }
    })
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    cloud.addColorStop(0, boom ? '#ffcf77' : '#d2bda4')
    cloud.addColorStop(0.48, tint ? tint + 'ba' : boom ? '#ff6d21a0' : '#b8a89690')
    cloud.addColorStop(1, '#6b584300')
    let frame = 0
    const start = performance.now()
    function draw(now: number) {
      ctx.clearRect(
        -originX / scale,
        -originY / scale,
        canvas.clientWidth / scale,
        canvas.clientHeight / scale,
      )
      const time = (now - start) / 1000
      if (time > 2.4) return
      for (const [i, p] of pieces.entries()) {
        const t = time - p.delay
        if (t <= 0 || t >= p.life) continue
        const drag = 1 - Math.exp(-t * 1.55)
        const x = p.vx * drag * 0.66
        const y = p.vy * drag * 0.66 + t * t * (win ? 310 : boom ? 175 : 108)
        const fade = Math.min(1, (p.life - t) * 2)
        ctx.save()
        ctx.translate(x, y)
        ctx.globalAlpha = fade
        if (win) {
          ctx.rotate(t * p.spin)
          if (p.coin) {
            ctx.scale(Math.max(0.17, Math.abs(Math.cos(t * 7 + i))), 1)
            ctx.fillStyle = tint ?? '#ffae19'
            ctx.strokeStyle = '#ffeb8a'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(0, 0, p.width, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
            ctx.font = 'bold ' + p.width * 1.5 + 'px sans-serif'
            ctx.textAlign = 'center'
            ctx.fillStyle = '#8a4307'
            ctx.fillText('$', 0, p.width * 0.53)
          } else {
            ctx.fillStyle = p.color
            ctx.fillRect(0, 0, p.width, 14 * Math.cos(t * p.spin))
          }
        } else if (i % 3 === 0) {
          const size = 40 + 90 * t
          ctx.scale(size, size)
          ctx.globalAlpha = fade * 0.55
          ctx.fillStyle = cloud
          ctx.fillRect(-1, -1, 2, 2)
        } else {
          ctx.rotate(Math.atan2(p.vy + 300 * t, p.vx))
          ctx.fillStyle = boom ? '#ffcc63' : '#996137'
          ctx.fillRect(0, -1, p.width * (boom ? 3 : 1), 2)
        }
        ctx.restore()
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [boom, win, tint])
  return (
    <div className={'effects ' + (boom ? 'boom' : win ? 'win' : 'loss')} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
