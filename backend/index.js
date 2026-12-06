import { loadEnvironment } from './ai.js'
import { createApp } from './app.js'
import { closeDb, initDb } from './db/index.js'

loadEnvironment()

const port = Number(process.env.PORT || 3001)
const dbInfo = await initDb()
const app = createApp()

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Smart Agri Assistant server listening on http://localhost:${port} (db: ${dbInfo.engine})`)
})

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`)
  server.close(async () => {
    await closeDb()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
