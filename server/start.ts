import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { attach } from './socket'

const port = Number(process.env.PORT || 5173)
const host = process.env.HOST || '0.0.0.0'
const types: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
}
const server = createServer(async (req, res) => {
  const route = req.url?.split('?')[0] ?? ''
  const file = route === '/' ? '/index.html' : route
  const mime = types[file.split('.').at(-1)!]
  if (mime && /^\/(assets\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)) {
    try {
      const data = await readFile('dist' + file)
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': file.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      })
      res.end(data)
      return
    } catch {
      /* missing asset */
    }
  }
  res.writeHead(404).end()
})
const address = Object.values(networkInterfaces())
  .flat()
  .find(
    (ip) =>
      ip?.family === 'IPv4' &&
      !ip.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address),
  )
const lan = address && host === '0.0.0.0' ? 'http://' + address.address + ':' + port : undefined
attach(server, lan)
server.listen(port, host, () => console.log('Silent Auction', lan ?? 'http://localhost:' + port))
