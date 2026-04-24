import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'

const root = resolve(new URL('..', import.meta.url).pathname)
const outDir = resolve(root, 'public/assets/thumbnails')
const host = '127.0.0.1'
const port = 5174
const baseUrl = `http://${host}:${port}`

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const types = [
  'bed',
  'bunkBed',
  'nightstand',
  'dresser',
  'sofa',
  'loveseat',
  'accentChair',
  'diningChair',
  'coffeeTable',
  'diningTable',
  'wallTv',
  'desk',
  'vanity',
  'deskMirror',
  'wardrobe',
  'bookshelf',
  'sideboard',
  'shoeRack',
  'floorLamp',
  'deskLamp',
]

function waitForServer() {
  const deadline = Date.now() + 15_000
  while (Date.now() < deadline) {
    const res = spawnSync('curl', ['-fsS', baseUrl], {
      cwd: root,
      stdio: 'ignore',
    })
    if (res.status === 0) return
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250)
  }
  throw new Error(`Vite server did not start at ${baseUrl}`)
}

mkdirSync(outDir, { recursive: true })

const vite = spawn(
  'pnpm',
  ['exec', 'vite', '--host', host, '--port', String(port), '--strictPort'],
  {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  }
)

vite.stdout.on('data', (chunk) => process.stdout.write(chunk))
vite.stderr.on('data', (chunk) => process.stderr.write(chunk))

try {
  waitForServer()

  for (const type of types) {
    const output = resolve(outDir, `${type}.png`)
    mkdirSync(dirname(output), { recursive: true })
    const url = `${baseUrl}/thumbnail.html?type=${encodeURIComponent(type)}`
    const result = spawnSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=512,384',
        '--virtual-time-budget=5000',
        `--screenshot=${output}`,
        url,
      ],
      {
        cwd: root,
        stdio: 'inherit',
      }
    )
    if (result.status !== 0) {
      throw new Error(`Failed to render thumbnail for ${type}`)
    }
    console.log(`rendered ${output}`)
  }
} finally {
  vite.kill('SIGTERM')
}
