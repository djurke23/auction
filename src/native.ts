type Bridge = { postMessage: (s: string) => void }
const native = (
  window as Window & { webkit?: { messageHandlers?: { impact?: Bridge; invitePush?: Bridge } } }
).webkit?.messageHandlers
export const haptic = (event: 'win' | 'loss' | 'bid' | 'slam') => native?.impact?.postMessage(event)
export const push = native?.invitePush
export function askToken() {
  return new Promise<string>((resolve, reject) => {
    function close() {
      clearTimeout(timer)
      window.removeEventListener('auction-token', receive)
    }
    function receive(e: Event) {
      close()
      const token = (e as CustomEvent).detail
      if (token) resolve('apns:' + token)
      else reject(new Error('Enable notifications for Silent Auction in Settings.'))
    }
    const timer = setTimeout(() => {
      close()
      reject(new Error('No response from Apple. Try again.'))
    }, 30000)
    window.addEventListener('auction-token', receive)
    push?.postMessage('on')
  })
}
