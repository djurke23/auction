import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  copyFileSync,
} from 'node:fs'
import { build } from 'esbuild'
const html = readFileSync('dist/Silent-Auction.html', 'utf8')
const compiled = await build({
  entryPoints: ['server/worker.ts'],
  platform: 'browser',
  format: 'esm',
  bundle: true,
  write: false,
  target: 'es2022',
})
for (const file of readdirSync('dist')) rmSync('dist/' + file, { recursive: true, force: true })
mkdirSync('dist/server', { recursive: true })
mkdirSync('dist/.openai', { recursive: true })
if (existsSync('.openai/hosting.json')) copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
writeFileSync(
  'dist/server/index.js',
  'const GAME_HTML=' + JSON.stringify(html) + ';\n' + compiled.outputFiles[0].text,
)
