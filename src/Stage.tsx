import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import { buildScene, type Pose } from './auctionScene'
import { Crate, Shape } from './Crate'
import { items } from './items'
import { Art } from './Equipment'
import type { Tool } from './game'

type StageProps = Pose & { scanIcon?: string; index: number; tool: Tool | null }
export const Stage = memo(function Stage(props: StageProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [speaking, voice] = useState<number[]>([])
  useEffect(() => {
    const receive = (e: Event) => voice((e as CustomEvent<number[]>).detail)
    window.addEventListener('speaking6', receive)
    return () => window.removeEventListener('speaking6', receive)
  }, [])
  const pose = useRef(props)
  pose.current = { ...props, speaking }
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    const canvas = ref.current!
    let dispose: (() => void) | null = null
    const lost = () => {
      dispose?.()
      dispose = null
      setFallback(true)
    }
    canvas.addEventListener('webglcontextlost', lost)
    const handle = requestAnimationFrame(() => {
      try {
        dispose = buildScene(canvas, () => pose.current)
      } catch (error) {
        console.warn('Using vector scene', error)
      }
      if (!dispose) setFallback(true)
    })
    return () => {
      cancelAnimationFrame(handle)
      canvas.removeEventListener('webglcontextlost', lost)
      dispose?.()
    }
  }, [])
  const { index, opened, opening, round, tool, color } = props
  const item = items[index] ?? { ...items[0], icon: props.scanIcon ?? '' }
  return (
    <>
      <div className="shaft" />
      <div className="motes" aria-hidden="true">
        {Array.from({ length: 58 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 8 + ((i * 59) % 85) + '%',
              top: 20 + ((i * 47) % 64) + '%',
              animationDuration: 4 + (i % 9) + 's',
              animationDelay: -(i % 17) * 0.54 + 's',
              width: 1 + (i % 3) + 'px',
            }}
          />
        ))}
      </div>
      {opened && !fallback && (
        <div className="loot" style={{ '--loot': color } as CSSProperties}>
          <div className="rays" />
        </div>
      )}
      {fallback ? (
        props.gallery ? null : (
          <Crate round={round} item={item} tool={tool} opened={opened} opening={opening} />
        )
      ) : (
        <>
          <canvas
            ref={ref}
            className={props.scanning ? 'model fixed-angle' : 'model'}
            title={props.scanning ? 'X-ray view' : 'Drag to rotate'}
            tabIndex={0}
            aria-label={
              opened
                ? 'Rotate item by dragging or using left and right arrows'
                : 'Rotate crate by dragging or using left and right arrows'
            }
          />
          {!opened && !opening && tool && tool !== 'Stethoscope' && (
            <div className="scanner">
              <div className={tool === 'Flashlight' ? 'peek' : 'xray'}>
                <Shape path={item.icon} />
              </div>
            </div>
          )}
        </>
      )}
      {opening && !props.reduced && (
        <div className="charging" aria-hidden="true">
          {Array.from({ length: 34 }, (_, i) => (
            <i
              key={i}
              style={{ '--angle': i * 137.507 + 'deg', animationDelay: i / 39 + 's' } as CSSProperties}
            />
          ))}
        </div>
      )}
      {opened && !props.gallery && !props.reduced && <div className="nova" />}
      {fallback && props.gallery && (
        <div className="fallback-label">Illustrated preview · WebGL unavailable</div>
      )}
      {opened && fallback && (
        <div className="loot" style={{ '--loot': color } as CSSProperties}>
          <div className="rays" />
          {index < 19 ? (
            <Art index={index} />
          ) : (
            <svg viewBox="0 0 100 100" className="sprite" aria-hidden="true">
              <path
                d={item.icon}
                fill={item.revealColor}
                stroke="#221716"
                strokeWidth="3"
                fillRule="evenodd"
              />
              {index === 19 ? (
                <path
                  d="M29 34q5 -8 10 0M56 34q5 -8 10 0M45 41l4 3 4 -3"
                  fill="none"
                  stroke="#251c19"
                  strokeWidth="3"
                />
              ) : (
                index === 20 && <path d="M36 64h27" stroke="#142338" strokeWidth="6" />
              )}
            </svg>
          )}
        </div>
      )}
    </>
  )
})
