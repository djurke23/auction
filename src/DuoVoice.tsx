import { api } from './Account'
import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff } from 'lucide-react'
import type { State } from './game'
import type { Request } from './protocol'

type Post = (a: Request) => void
function Peer({
  stream,
  to,
  me,
  signal,
  post,
  status,
  servers,
}: {
  stream: MediaStream
  to: number
  me: number
  signal?: string
  post: Post
  servers: RTCIceServer[]
  status: (s: string) => void
}) {
  const player = useRef<HTMLAudioElement>(null)
  const pc = useRef<RTCPeerConnection | undefined>(undefined)
  const emit = useRef(post),
    report = useRef(status)
  emit.current = post
  report.current = status
  const caller = me < to
  const [version, reset] = useState(0)
  useEffect(() => {
    const connection = new RTCPeerConnection({ iceServers: servers })
    pc.current = connection
    const active = () => pc.current === connection
    connection.ontrack = (e) => {
      const a = player.current
      if (!active() || !a) return
      a.srcObject = new MediaStream([e.track])
      a.volume = Math.abs(me - to) === 2 ? 0.65 : 1
      a.play().catch(() => {
        if (active()) report.current('Tap audio')
      })
    }
    connection.onicecandidate = (e) => {
      if (!e.candidate && active() && connection.localDescription)
        emit.current({ type: 'VOICE', to, round: 0, signal: JSON.stringify(connection.localDescription) })
    }
    let retry = 0,
      sampling = false,
      last = ''
    const level = window.setInterval(async () => {
      if (connection.connectionState !== 'connected' || sampling || document.hidden) return
      sampling = true
      try {
        const stats = await connection.getStats()
        let talking = false
        stats.forEach((s) => {
          if (s.type === 'inbound-rtp' && s.audioLevel > 0.025) talking = true
        })
        const state = talking ? 'Speaking' : 'Live'
        if (active() && state !== last) {
          last = state
          report.current(state)
        }
      } catch {
        /* Older WebKit versions may omit inbound levels. */
      } finally {
        sampling = false
      }
    }, 390)
    connection.onconnectionstatechange = () => {
      if (!active()) return
      if (connection.connectionState === 'connected') {
        clearTimeout(retry)
        retry = 0
        report.current('Live')
      }
      if (['failed', 'disconnected'].includes(connection.connectionState)) {
        report.current('Retry mic')
        if (!retry && caller)
          retry = window.setTimeout(
            () => {
              if (active()) reset((n) => n + 1)
            },
            Math.min(15000, 2800 + 1500 * version),
          )
      }
    }
    stream.getTracks().forEach((t) => connection.addTrack(t, stream))
    if (caller)
      void connection.setLocalDescription().catch(() => {
        if (active()) report.current('Retry mic')
      })
    return () => {
      clearInterval(level)
      clearTimeout(retry)
      pc.current = undefined
      connection.close()
      emit.current({ type: 'VOICE', round: 0, to, signal: '' })
    }
  }, [stream, me, to, version, servers])
  useEffect(() => {
    const c = pc.current
    if (!c) return
    if (!signal) {
      if (c.remoteDescription) {
        report.current('Waiting…')
        reset((n) => n + 1)
      }
      return
    }
    async function receive() {
      if (!signal || !c) return
      try {
        const desc = JSON.parse(signal)
        if (
          desc.type !== (caller ? 'answer' : 'offer') ||
          !desc.sdp?.includes('m=audio') ||
          desc.sdp.includes('m=video')
        )
          return
        if (c.remoteDescription?.sdp === desc.sdp) return
        if (c.remoteDescription) {
          reset((n) => n + 1)
          return
        }
        if (caller && c.signalingState !== 'have-local-offer') return
        await c.setRemoteDescription(desc)
        if (!caller && pc.current === c) await c.setLocalDescription(await c.createAnswer())
      } catch {
        if (pc.current === c) report.current('Retry mic')
      }
    }
    void receive()
  }, [signal, version, caller])
  return <audio ref={player} autoPlay playsInline />
}
export function DuoVoice({ game, post }: { game: State; post: Post }) {
  const [servers, ice] = useState<RTCIceServer[]>([{ urls: 'stun:stun.l.google.com:19302' }])
  const [stream, set] = useState<MediaStream>()
  const [states, update] = useState<Record<number, string>>({})
  const [status, label] = useState('Voice off')
  const token = useRef(0)
  const mic = useRef<MediaStream | undefined>(undefined)
  const peers = game.online?.peers ?? []
  const live = peers.filter((i) => ['Live', 'Speaking'].includes(states[i])).length
  const speakers = peers
    .filter((i) => states[i] === 'Speaking')
    .map((i) => game.online!.names[game.online!.seats.indexOf(i)])
  useEffect(() => {
    const send = (seats: number[]) => window.dispatchEvent(new CustomEvent('speaking6', { detail: seats }))
    send(peers.filter((i) => states[i] === 'Speaking').map((i) => game.online!.seats.indexOf(i)))
    return () => {
      send([])
    }
  }, [states, stream])
  function stop() {
    token.current++
    mic.current?.getTracks().forEach((t) => t.stop())
    mic.current = undefined
    set(undefined)
    label('Voice off')
    update({})
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [])
  async function toggle() {
    if (stream || status === 'Opening…') {
      stop()
      return
    }
    const current = ++token.current
    label('Opening…')
    try {
      if (!window.RTCPeerConnection) throw Error()
      const relay = import.meta.env.VITE_TABLE_API
        ? api<{ ice?: RTCIceServer }>('ice').catch(() => null)
        : null
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      })
      const turn = await Promise.race([
        relay,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1300)),
      ])
      if (current !== token.current || document.hidden) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      if (turn?.ice) ice([{ urls: 'stun:stun.l.google.com:19302' }, turn.ice])
      mic.current = media
      set(media)
      label('Waiting…')
    } catch {
      if (current === token.current) label('Mic blocked')
    }
  }
  return (
    <>
      {stream &&
        peers.map((to) => (
          <Peer
            key={to}
            servers={servers}
            to={to}
            me={game.online!.seats[0]}
            signal={game.online?.signals?.[to]}
            post={post}
            stream={stream}
            status={(s) => update((v) => ({ ...v, [to]: s }))}
          />
        ))}
      {stream && !!speakers.length && (
        <span className="talking5" translate="no">
          ◉ {speakers.join(' · ')}
        </span>
      )}
      <button className={'mic ' + (stream ? 'on' : '')} aria-pressed={!!stream} onClick={toggle}>
        {stream ? <Mic size={16} /> : <MicOff size={16} />}
        {live
          ? peers.length === 1
            ? 'Live'
            : 'Live ' + live + '/' + peers.length
          : (peers.map((i) => states[i]).find((s) => s === 'Retry mic' || s === 'Tap audio') ?? status)}
      </button>
    </>
  )
}
