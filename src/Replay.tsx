import { useEffect, useRef, useState } from 'react'
import { Film, Download, X } from 'lucide-react'
import { money, result, type State } from './game'
import { names } from './bidders'
import { faces } from './rules'
import { audio } from './audio'
type Clip = { match: string; blob: Blob; url: string; label: string; impact: number }
let clips: Clip[] = []
const listeners = new EventTarget()
// Re-encode just the top moments. The source clips have no mic tracks.
let rendering = ''
async function recap(match: string) {
  if (rendering === match || document.hidden) return
  const best = clips
    .filter((clip) => clip.match === match)
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 3)
  if (!best.length) return
  rendering = match
  const source = document.createElement('video')
  source.playsInline = true
  source.muted = true
  source.loop = true
  const canvas = document.createElement('canvas')
  canvas.width = 576
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  const stream = canvas.captureStream(25)
  let timer = 0,
    done = 0
  const clean = () => {
    clearInterval(timer)
    clearTimeout(done)
    document.removeEventListener('visibilitychange', cancel)
    stream.getTracks().forEach((t) => t.stop())
    source.pause()
    source.removeAttribute('src')
    source.load()
  }
  let recorder: MediaRecorder | undefined
  const cancel = () => {
    if (recorder?.state === 'recording') {
      recorder.onstop = null
      recorder.stop()
    }
    clean()
  }
  try {
    const frames: Blob[] = []
    recorder = new MediaRecorder(stream, { mimeType: best[0].blob.type, videoBitsPerSecond: 2700000 })
    recorder.ondataavailable = (e) => {
      if (e.data.size) frames.push(e.data)
    }
    recorder.onstop = () => {
      clean()
      if (!frames.length) return
      const blob = new Blob(frames, { type: recorder!.mimeType })
      if (clips.length >= 5) URL.revokeObjectURL(clips.pop()!.url)
      clips = [
        { match, label: 'Top moments · 15s', url: URL.createObjectURL(blob), blob, impact: Infinity },
        ...clips,
      ]
      listeners.dispatchEvent(new Event('ready'))
    }
    document.addEventListener('visibilitychange', cancel)
    source.src = URL.createObjectURL(best[0].blob)
    const first = source.src
    try {
      await source.play()
    } finally {
      URL.revokeObjectURL(first)
    }
    const start = performance.now()
    let last = 0
    const draw = () => {
      const ms = performance.now() - start,
        part = Math.min(2, Math.floor(ms / 5000))
      if (part !== last) {
        last = part
        const url = URL.createObjectURL(best[part % best.length].blob)
        source.src = url
        void source
          .play()
          .catch(cancel)
          .finally(() => URL.revokeObjectURL(url))
      }
      if (source.readyState < 2) return
      ctx.drawImage(source, 0, 0)
      ctx.fillStyle = '#161116'
      ctx.fillRect(0, 955, 576, 69)
      ctx.fillStyle = '#ffbf44'
      ctx.fillRect(0, 1016, (576 * ms) / 15000, 8)
      ctx.font = '700 25px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('TOP MOMENTS   /   0' + (part + 1), 288, 995)
    }
    recorder.start()
    draw()
    timer = window.setInterval(draw, 40)
    done = window.setTimeout(() => {
      if (recorder?.state === 'recording') recorder.stop()
    }, 15000)
  } catch {
    cancel()
  }
}
export function useReplay(s: State) {
  const ref = useRef(s)
  ref.current = s
  useEffect(() => {
    if (s.phase !== 'GAME_OVER') return
    // Give the last reveal a chance to finish encoding.
    window.setTimeout(() => void recap(s.match), 4200)
  }, [s.phase, s.match])
  const opening = s.phase === 'REVEAL' && !s.opened
  useEffect(() => {
    if (!opening || !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return
    const source = document.querySelector<HTMLCanvasElement>('.room canvas.model')
    if (!source) return
    const canvas = document.createElement('canvas')
    canvas.width = 576
    canvas.height = 1024
    const c = canvas.getContext('2d')
    if (!c) return
    const stream = canvas.captureStream(25)
    // Only procedural effects enter the recording, never microphone or peer audio.
    const effects = audio.ctx?.createMediaStreamDestination()
    if (effects) {
      audio.bus?.connect(effects)
      effects.stream.getAudioTracks().forEach((t) => stream.addTrack(t))
    }
    const dispose = () => {
      stream.getTracks().forEach((t) => t.stop())
      if (effects) audio.bus?.disconnect(effects)
    }
    let recorder: MediaRecorder
    try {
      const mimeType = ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      )
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3000000 })
    } catch {
      dispose()
      return
    }
    const frames: BlobPart[] = []
    const started = performance.now()
    let opened: State | undefined
    const glow = c.createRadialGradient(288, 500, 65, 288, 500, 500)
    glow.addColorStop(0, '#663619')
    glow.addColorStop(1, '#090810')
    recorder.ondataavailable = (e) => {
      if (e.data.size) frames.push(e.data)
    }
    recorder.onstop = () => {
      dispose()
      if (!frames.length || !opened) return
      const blob = new Blob(frames, { type: recorder.mimeType })
      const outcome = result(opened)
      const impact = outcome.boom ? 100000 : Math.abs(outcome.net)
      clips.sort((a, b) => b.impact - a.impact)
      if (clips.length >= 5) URL.revokeObjectURL(clips.pop()!.url)
      clips = [
        {
          match: s.match,
          blob,
          url: URL.createObjectURL(blob),
          label: 'Lot ' + s.round + ' · ' + outcome.item.name,
          impact,
        },
        ...clips,
      ]
      listeners.dispatchEvent(new Event('ready'))
    }
    let raf = 0
    const stop = () => {
      cancelAnimationFrame(raf)
      if (recorder.state !== 'inactive') recorder.stop()
    }
    const draw = (now: number) => {
      const game = ref.current
      if (game.round !== s.round || game.match !== s.match || now - started > 5000) {
        stop()
        return
      }
      if (game.opened) opened = game
      c.fillStyle = glow
      c.fillRect(0, 0, 576, 1024)
      const line = (v: string, y: number, size: number, color = '#fff1dd') => {
        c.fillStyle = color
        c.textAlign = 'center'
        c.font = '800 ' + size + 'px "Barlow Condensed",sans-serif'
        c.fillText(v, 288, y, 538)
      }
      line('SILENT AUCTION', 93, 64, '#ffbd40')
      line('LOT ' + s.round + '   /   ' + s.venue.toUpperCase(), 141, 27)
      const width = Math.min(source.width, source.height * 1.08)
      const h = (576 * source.height) / Math.max(1, width)
      if (source.width && source.height)
        c.drawImage(source, (source.width - width) / 2, 0, width, source.height, 0, 465 - h / 2, 576, h)
      const who =
        s.leader === null
          ? 'NO SALE'
          : (s.online?.names ?? names)[s.leader].toUpperCase() + '  ·  ' + money(s.price)
      line(who, 207, 38)
      if (game.reaction)
        line(
          (game.online?.names ?? names)[game.reaction.seat] + '  ' + faces[game.reaction.face],
          720,
          36,
          '#ffcd78',
        )
      if (opened) {
        const r = result(opened)
        line(r.badge, 802, 72, r.net < 0 ? '#ff725f' : '#ffe466')
        line(r.item.name.toUpperCase(), 859, 44)
        line((r.net > 0 ? '+' : '') + money(r.net), 931, 56, r.net > 0 ? '#5ce8b5' : '#fff3df')
      } else line('GOING ONCE…', 814, 48)
      raf = requestAnimationFrame(draw)
    }
    try {
      recorder.start()
      raf = requestAnimationFrame(draw)
    } catch {
      dispose()
      return
    }
    const timer = setTimeout(stop, 5400)
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [s.match, s.round, s.phase === 'REVEAL' || s.phase === 'GAME_OVER'])
}
export function ClipButton() {
  const [list, set] = useState(clips)
  const [index, pick] = useState(0)
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const change = () => {
      set(clips)
      pick(0)
    }
    listeners.addEventListener('ready', change)
    return () => listeners.removeEventListener('ready', change)
  }, [])
  if (!list[index]) return null
  const { url: video, blob: last } = list[index]
  const mp4 = last.type.includes('mp4')
  const native = (
    window as Window & { webkit?: { messageHandlers?: { shareClip?: { postMessage: (s: string) => void } } } }
  ).webkit?.messageHandlers?.shareClip
  function share() {
    if (!last) return
    const reader = new FileReader()
    reader.onload = () => native?.postMessage(String(reader.result).split(',')[1])
    reader.readAsDataURL(last)
  }
  return (
    <>
      <button
        className="clip-btn"
        onClick={() => {
          modal.current?.showModal()
          modal.current
            ?.querySelector('video')
            ?.play()
            .catch(() => {})
        }}
      >
        <Film size={16} /> Replay{list[0]?.impact === Infinity ? ' · 15s' : ''}
      </button>
      <dialog
        className="clip-modal"
        ref={modal}
        onClose={() => modal.current?.querySelector('video')?.pause()}
      >
        <button aria-label="Close replay" onClick={() => modal.current?.close()}>
          <X />
        </button>
        <video playsInline controls loop src={video} />
        <select
          key={list.length}
          value={index}
          aria-label="Highlight"
          onChange={(e) => pick(+e.target.value)}
        >
          {list.map((clip, i) => (
            <option key={clip.url} value={i}>
              {clip.label}
            </option>
          ))}
        </select>
        {native && mp4 ? (
          <button onClick={share}>Share clip</button>
        ) : (
          <a href={video} download={'Silent-Auction.' + (mp4 ? 'mp4' : 'webm')}>
            <Download size={18} /> Save clip
          </a>
        )}
      </dialog>
    </>
  )
}
