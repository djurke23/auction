import { language, tr } from './lang/text'
import { useEffect, useState } from 'react'
import { RotateCcw, Volume2, VolumeX } from 'lucide-react'

function Portrait({ talking }: { talking: boolean }) {
  return (
    <svg className={'silas ' + (talking ? 'speaking' : '')} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="aura">
          <stop stopColor="#ffbf44" />
          <stop offset="1" stopColor="#864510" />
        </radialGradient>
        <linearGradient id="skin" x2="1" y2=".4">
          <stop stopColor="#ffe0ac" />
          <stop offset="1" stopColor="#c47642" />
        </linearGradient>
        <clipPath id="host-frame">
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>
      <g clipPath="url(#host-frame)" stroke="#160f15" strokeWidth="2" strokeLinejoin="round">
        <path d="M0 0H100V100H0Z" fill="url(#aura)" />
        <path d="M6 100L15 82 42 72H61L87 82 100 100" fill="#222430" />
        <path d="M24 79L48 99 69 76 60 71H37Z" fill="#fff2cd" />
        <path d="M33 82L50 88 65 82V97L50 92 33 97Z" fill="#c93832" />
        <path fill="#ded4bf" d="M22 37Q13 43 21 59L18 65 35 62H69L84 66 80 58Q86 42 76 36Z" />
        <path
          d="M22 47Q13 43 19 55L25 59Q31 83 49 83Q70 82 75 58L80 53Q84 42 76 46L73 29 24 31Z"
          fill="url(#skin)"
        />
        <path fill="#8f4727" stroke="none" d="M66 34L71 55 64 68 54 80Q69 77 75 53L74 34Z" />
        <path d="M27 46Q30 38 44 45L42 48Z M54 44Q70 33 70 44L56 47Z" fill="#40231c" />
        <g className="host-eyes" fill="#211419" stroke="none">
          <ellipse cx="36" cy="51" rx="2.7" ry="4" />
          <ellipse cx="62" cy="51" rx="2.7" ry="4" />
        </g>
        <circle cx="62" cy="51" r="10" strokeWidth="3.5" fill="#ffedb02c" />
        <circle cx="62" cy="51" r="10" stroke="#ffd059" strokeWidth="2" fill="none" />
        <path d="M71 55Q83 74 71 82" fill="none" stroke="#ffd059" />
        <ellipse className="host-mouth" cx="48" cy="70" rx="8" ry="5" fill="#48151e" />
        <path d="M48 60C34 52 32 71 19 61Q24 79 48 66Q69 79 79 61C63 70 62 52 48 60Z" fill="#f7dfb2" />
        <path d="M46 50L41 59Q48 65 54 59" fill="#d68255" strokeLinecap="round" />
        <g transform="rotate(-6 50 35)">
          <path d="M27 34L20 3Q46 -5 78 4L72 35Z" fill="#1b1922" />
          <path d="M29 6L34 31H43L37 4Z" fill="#343541" stroke="none" />
          <path d="M25 23Q52 18 74 24L72 34H27Z" fill="#9c2727" />
          <path d="M13 35Q48 25 86 35Q82 43 51 39Q21 43 13 35Z" fill="#14141c" />
          <path d="M60 24L65 18 70 24 65 30Z" fill="#ffbd34" />
        </g>
      </g>
      <circle cx="50" cy="50" r="48" fill="none" stroke="#ffcc73" strokeWidth="2.5" />
    </svg>
  )
}

export function Auctioneer({ text, volume }: { text: string; volume: number }) {
  const [active, setActive] = useState(false)
  const [silent, setSilent] = useState(() => {
    try {
      return localStorage.getItem('auction.silentGuide') === 'true'
    } catch {
      return false
    }
  })
  const [retry, replay] = useState(0)
  const [failed, setFailed] = useState(false)
  const supported = !!window.speechSynthesis && !!window.SpeechSynthesisUtterance
  useEffect(() => {
    if (!supported || silent || !volume) return
    const synth = window.speechSynthesis
    let disposed = false
    const phrase = new SpeechSynthesisUtterance(tr(text))
    function speak() {
      const voices = synth.getVoices().filter((v) => v.lang.startsWith(language))
      const preferred =
        language === 'sr'
          ? voices[0]
          : voices.find((v) => /daniel|arthur|george|ryan|alex|aaron|david/i.test(v.name))
      if (preferred) phrase.voice = preferred
      phrase.lang = preferred?.lang ?? (language === 'sr' ? 'sr-RS' : 'en-US')
      phrase.volume = volume
      phrase.rate = 0.98
      phrase.pitch = 0.9
      phrase.onstart = () => {
        if (!disposed) {
          setActive(true)
          setFailed(false)
        }
      }
      phrase.onend = () => {
        if (!disposed) setActive(false)
      }
      phrase.onerror = () => {
        if (!disposed) {
          setActive(false)
          setFailed(true)
        }
      }
      synth.speak(phrase)
    }
    const start = setTimeout(speak, 120)
    return () => {
      disposed = true
      clearTimeout(start)
      synth.cancel()
      setActive(false)
    }
  }, [text, silent, volume, retry, supported])
  const quiet = silent || !volume || !supported
  return (
    <div className="auctioneer">
      <Portrait talking={active} />
      <div>
        <b>Silas</b>
        <small>{!supported || failed ? 'Text guide' : volume === 0 ? 'Game muted' : 'Auctioneer'}</small>
      </div>
      <button
        disabled={quiet}
        title="Repeat this step"
        aria-label="Repeat this step"
        onClick={() => replay((n) => n + 1)}
      >
        <RotateCcw size={17} />
      </button>
      <button
        disabled={!supported || !volume}
        aria-label={quiet ? 'Enable narration' : 'Mute narration'}
        title={quiet ? 'Enable narration' : 'Mute narration'}
        onClick={() => {
          try {
            localStorage.setItem('auction.silentGuide', String(!silent))
          } catch {}
          setSilent(!silent)
        }}
      >
        {quiet ? <VolumeX size={19} /> : <Volume2 size={19} />}
      </button>
    </div>
  )
}
