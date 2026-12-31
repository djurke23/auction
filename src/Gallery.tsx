import { useState } from 'react'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { items } from './items'
import { pad } from './game'
import { Stage } from './Stage'
export function Gallery({
  reduced,
  start = 0,
  fixed = false,
  collection,
}: {
  reduced: boolean
  start?: number
  fixed?: boolean
  collection?: number[]
}) {
  const [index, set] = useState(start)
  function step(delta: number) {
    if (collection)
      set(collection[(collection.indexOf(index) + delta + collection.length) % collection.length])
    else set((index + delta + items.length) % items.length)
  }
  return (
    <div className="gallery">
      <div className="stage">
        <Stage
          index={index}
          round={1}
          gallery={!collection}
          collection={!!collection}
          cargo={collection && [index, ...collection.filter((i) => i !== index).slice(0, 2)]}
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
        <button
          hidden={fixed}
          disabled={fixed}
          className="icon"
          onClick={() => step(-1)}
          aria-label="Previous item"
        >
          <ChevronLeft />
        </button>
        <div aria-live="polite">
          <small hidden={fixed}>
            {collection
              ? 'Showroom · ' + (collection.indexOf(index) + 1) + ' / ' + collection.length
              : pad(index + 1) + ' / ' + items.length}
          </small>
          <h4>{items[index].name}</h4>
        </div>
        <button
          hidden={fixed}
          disabled={fixed}
          className="icon"
          onClick={() => step(1)}
          aria-label="Next item"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
