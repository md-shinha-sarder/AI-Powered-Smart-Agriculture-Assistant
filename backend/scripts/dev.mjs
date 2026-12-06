import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const port = Number(process.env.PORT || 3001)
const healthUrl = `http://127.0.0.1:${port}/api/health`

async function isBackendReady() {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(1000) })
    return response.ok
  } catch {
    return false
  }
}

async function waitForBackend(backendChild) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (backendChild.exitCode !== null) {
      throw new Error(`Backend exited early with code ${backendChild.exitCode}`)
    }
    if (await isBackendReady()) return
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 150))
  }
  throw new Error(`Backend did not become ready on port ${port} in time.`)
}

let backendProcess = null
let viteProcess = null
let shuttingDown = false

function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  if (viteProcess && viteProcess.exitCode === null) viteProcess.kill('SIGTERM')
  if (backendProcess && backendProcess.exitCode === null) backendProcess.kill('SIGTERM')
  process.exit(exitCode)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

const alreadyRunning = await isBackendReady()
if (!alreadyRunning) {
  backendProcess = spawn(process.execPath, [resolve(rootDir, 'backend/index.js')], {
    cwd: rootDir,
    stdio: 'inherit',
  })
  backendProcess.on('exit', (code) => {
    if (!shuttingDown) shutdown(code ?? 1)
  })
  await waitForBackend(backendProcess)
} else {
  console.log(`Backend already running on http://localhost:${port}`)
}

const viteBin = resolve(rootDir, 'node_modules/vite/bin/vite.js')
viteProcess = spawn(process.execPath, [viteBin], {
  cwd: rootDir,
  stdio: 'inherit',
})
viteProcess.on('exit', (code) => {
  if (!shuttingDown) shutdown(code ?? 0)
})
