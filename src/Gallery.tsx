import { useState } from 'react'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { items } from './items'
import { pad } from './game'
import { Stage } from './Stage'
export function Gallery({ reduced }: { reduced: boolean }) {
  const [index, set] = useState(0)
  function step(delta: number) {
    set((index + delta + items.length) % items.length)
  }
  return (
    <div className="gallery">
      <div className="stage">
        <Stage
          index={index}
          round={1}
          gallery
          reduced={reduced}
          opened
          opening={false}
          paused={false}
          urgent={false}
          scanning={false}
          color={items[index].revealColor}
          price={0}
          tool={null}
        />
      </div>
      <div className="gallery-controls">
        <button className="icon" onClick={() => step(-1)} aria-label="Previous item">
          <ChevronLeft />
        </button>
        <div aria-live="polite">
          <small>
            {pad(index + 1)} / {items.length}
          </small>
          <h4>{items[index].name}</h4>
        </div>
        <button className="icon" onClick={() => step(1)} aria-label="Next item">
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
