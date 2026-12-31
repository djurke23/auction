import { useLayoutEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, Crosshair } from 'lucide-react'

import { descriptions, type Mode } from './rules'
import { Auctioneer } from './Auctioneer'
const steps = [
  {
    target: '.bidders',
    title: 'Welcome to the table',
    text: 'I’m Silas, your auctioneer. You each start with $1,000. Buy low and finish five rounds with the most cash.',
  },
  {
    target: '.clue',
    title: 'Your private clue',
    text: 'You get one hint about the crate. Listen for a sound, read a scent or study a shadow. A ticking watch can sound just like a bomb.',
  },
  {
    target: '.tools',
    title: 'Choose one tool',
    text: 'Flashlight gives a one-second peek. X-ray shows a lasting slice. The stethoscope checks sound and weight. Pick one per round.',
  },
  {
    target: '.talk',
    title: 'Spot the bluff',
    text: 'The others have their own clues. Listen to what they say, then watch what they bid. They can lie.',
  },
  {
    target: '.bid-buttons',
    title: 'Make a bid',
    text: 'Open for $100 or raise the price. All in risks your full balance. Pass sits out this crate. This is a preview, so your money is safe.',
    demo: true,
  },
  {
    target: '.clock',
    title: 'Beat the clock',
    text: 'Each raise adds up to 1.2 seconds. At zero the highest bidder pays. Win a $600 item for $200 and you gain $400.',
    demo: true,
  },
  {
    target: '.start',
    title: 'You’re up',
    text: 'Inspect the crate at your own pace. Press Start bidding when you’re ready. A sold bomb or bankruptcy ends the game early.',
  },
]
export function previewBid(step: number) {
  return !!steps[step]?.demo
}
export function Tour({
  mode,
  step,
  volume,
  move,
  finish,
}: {
  mode: Mode
  step: number
  volume: number
  move: (step: number) => void
  finish: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const current = { ...steps[step] }
  if (step === 0 && mode !== 'Classic') current.text = 'I’m Silas, your auctioneer. ' + descriptions[mode]
  if (step === 4 && mode === 'Millionaire')
    current.text =
      'Open for $10,000 or raise the bid. All in risks your full balance. Pass sits out this crate.'
  if (step === 4 && mode === 'Sudden Death')
    current.text = 'Bid or pass. If everyone passes, a rotating seat has to buy for $100.'
  if (step === 6)
    current.text = 'Use one inspection tool before bidding closes. When you’re ready, start the auction.'
  const last = step === steps.length - 1
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useLayoutEffect(() => {
    const dialog = ref.current!
    const card = dialog.querySelector<HTMLElement>('.coach')!
    const ring = dialog.querySelector<HTMLElement>('.focus-ring')!
    const target = document.querySelector(current.target)!
    function measure() {
      const r = target.getBoundingClientRect()
      const w = dialog.clientWidth,
        h = dialog.clientHeight
      const a = card.offsetWidth,
        b = card.offsetHeight
      const cx = r.left + r.width / 2,
        cy = r.top + r.height / 2
      const left = Math.max(4, r.left - 6),
        top = Math.max(4, r.top - 6)
      Object.assign(ring.style, {
        left: left + 'px',
        top: top + 'px',
        width: Math.min(w - 4, r.right + 6) - left + 'px',
        height: Math.min(h - 4, r.bottom + 6) - top + 'px',
      })
      const side = r.left > a + 42 ? -1 : w - r.right > a + 42 ? 1 : 0
      const x = side < 0 ? r.left - a - 25 : side > 0 ? r.right + 25 : cx - a / 2
      const y = side ? cy - b / 2 : r.top > h - r.bottom ? r.top - b - 25 : r.bottom + 25
      card.style.left = Math.max(10, Math.min(x, w - a - 10)) + 'px'
      card.style.top = Math.max(10, Math.min(y, h - b - 10)) + 'px'
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const el of [target, dialog, card]) observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [step])
  const next = () => (last ? finish() : move(step + 1))
  return (
    <dialog
      ref={ref}
      className="tour"
      aria-label="Guided tour"
      onCancel={(e) => {
        e.preventDefault()
        finish()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next()
        if (e.key === 'ArrowLeft' && step > 0) move(step - 1)
      }}
    >
      <div className="focus-ring" />
      <div className="coach">
        <div className="coach-top">
          <Crosshair size={16} /> First auction · {step + 1} / {steps.length}
          <button onClick={finish}>Skip tour</button>
        </div>
        <div className="coach-meter">
          {steps.map((s, i) => (
            <i key={s.title} className={i <= step ? 'lit' : ''} />
          ))}
        </div>
        <Auctioneer text={current.text} volume={volume} />
        <div key={step} aria-live="polite">
          <h3>{current.title}</h3>
          <p>{current.text}</p>
        </div>
        <div className="coach-nav">
          {step > 0 && (
            <button className="icon" aria-label="Previous step" onClick={() => move(step - 1)}>
              <ChevronLeft />
            </button>
          )}
          <button autoFocus className="primary" onClick={next}>
            {last ? 'Let’s play' : 'Next'}
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
    </dialog>
  )
}
