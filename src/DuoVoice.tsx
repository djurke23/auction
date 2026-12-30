import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff } from 'lucide-react'
import type { State } from './game'
import type { Request } from './protocol'

export function DuoVoice({ game, post }: { game: State; post: (a: Request) => void }) {
  const [on, enable] = useState(false)
  const [status, set] = useState('Voice off')
  const call = useRef<RTCPeerConnection | null>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const send = useRef(post)
  send.current = post
  const offerer = game.online?.seats[0] === 0
  const signal = game.online?.signal
  const [connected, change] = useState(0)
  useEffect(() => {
    if (!on) return
    let disposed = false
    let stream: MediaStream | undefined
    const close = () => {
      stream?.getTracks().forEach((t) => t.stop())
      call.current?.close()
      call.current = null
    }
    async function start() {
      set('Opening…')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
          video: false,
        })
        if (disposed) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
        call.current = pc
        pc.ontrack = (event) => {
          if (audio.current) {
            audio.current.srcObject = new MediaStream([event.track])
            audio.current.play().catch(() => set('Tap audio'))
          }
        }
        pc.onconnectionstatechange = () => {
          if (disposed) return
          if (pc.connectionState === 'connected') set('Live')
          if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') set('Retry mic')
        }
        pc.onicecandidate = (e) => {
          if (!e.candidate && !disposed && pc.localDescription)
            send.current({ type: 'VOICE', round: game.round, signal: JSON.stringify(pc.localDescription) })
        }
        stream.getAudioTracks().forEach((track) => pc.addTrack(track, stream!))
        set('Waiting…')
        if (offerer) await pc.setLocalDescription(await pc.createOffer())
        change((n) => n + 1)
      } catch {
        if (!disposed) {
          set('Mic blocked')
          enable(false)
        }
      }
    }
    void start()
    const hide = () => {
      if (document.hidden) {
        set('Voice off')
        enable(false)
      }
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      disposed = true
      close()
      document.removeEventListener('visibilitychange', hide)
      send.current({ type: 'VOICE', round: game.round, signal: '' })
    }
  }, [on, offerer])
  useEffect(() => {
    const pc = call.current
    if (!signal || !pc || !on) return
    let active = true
    async function receive() {
      if (!pc || !signal) return
      try {
        const desc = JSON.parse(signal)
        if (
          desc.type !== (offerer ? 'answer' : 'offer') ||
          !desc.sdp?.includes('m=audio') ||
          desc.sdp.includes('m=video')
        )
          return
        if (pc.remoteDescription?.sdp === desc.sdp || (offerer && pc.signalingState !== 'have-local-offer'))
          return
        await pc.setRemoteDescription(desc)
        if (!offerer && active) await pc.setLocalDescription(await pc.createAnswer())
      } catch {
        if (active) set('Retry mic')
      }
    }
    void receive()
    return () => {
      active = false
    }
  }, [signal, connected, on, offerer])
  return (
    <>
      <audio ref={audio} playsInline autoPlay />
      <button
        className={'mic ' + (on ? 'on' : '')}
        aria-pressed={on}
        onClick={() => {
          if (status === 'Tap audio') {
            audio.current?.play().then(() => set('Live'))
            return
          }
          if (on) set('Voice off')
          enable(!on)
        }}
      >
        {on ? <Mic size={16} /> : <MicOff size={16} />}
        {status}
      </button>
    </>
  )
}
