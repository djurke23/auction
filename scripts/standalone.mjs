// Package the production app as an offline browser or OBS source.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => readFileSync('dist' + path, 'utf8')
const notices = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  'tailwindcss',
  'three',
  '@fontsource/barlow',
  '@fontsource/barlow-condensed',
]
  .map((pkg) => pkg + '\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'))
  .join('\n\n')
const html = read('/index.html').replace(
  '</head>',
  () =>
    '<template id="licenses">' +
    notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</template></head>',
)
writeFileSync('dist/index.html', html)
const standalone = html
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/, (_, href) => {
    const css = read(href).replace(/url\(["']?(\/[^"')]+\.(webp|woff2?))["']?\)/g, (_, path, ext) => {
      const mime = ext === 'webp' ? 'image/webp' : 'font/' + ext
      return 'url(data:' + mime + ';base64,' + readFileSync('dist' + path).toString('base64') + ')'
    })
    return '<style>' + css + '</style>'
  })
  .replace(
    /<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,
    (_, src) => '<script type="module">' + read(src).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (!standalone.includes('data:image/webp;base64,') || standalone.includes('src="/assets/'))
  throw new Error('Unexpected build structure')
writeFileSync('dist/Silent-Auction.html', standalone)
