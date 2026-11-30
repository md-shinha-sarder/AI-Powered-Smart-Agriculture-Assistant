import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { aiConfigured, aiProvider, analyzeLeaf, loadEnvironment, maximumBodySize, requestAdvice, requiredText, validateImage } from './ai.js'

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDirectory = resolve(projectRoot, 'dist')

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

async function readJson(request) {
  const chunks = []
  let totalSize = 0
  for await (const chunk of request) {
    totalSize += chunk.length
    if (totalSize > maximumBodySize) throw Object.assign(new Error('Request is too large.'), { status: 413 })
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('Send a valid JSON request.'), { status: 400 })
  }
}

function serveFrontend(response, pathname) {
  if (!existsSync(distDirectory)) {
    sendJson(response, 404, { error: 'Production app is not built yet. Run npm run build first.' })
    return
  }
  let requestedPath
  try {
    requestedPath = decodeURIComponent(pathname)
  } catch {
    sendJson(response, 400, { error: 'Invalid path.' })
    return
  }
  const relativePath = requestedPath === '/' ? 'index.html' : requestedPath.slice(1)
  const filePath = resolve(distDirectory, relativePath)
  if (!filePath.startsWith(`${distDirectory}${sep}`)) {
    sendJson(response, 403, { error: 'Forbidden.' })
    return
  }
  const target = existsSync(filePath) && statSync(filePath).isFile() ? filePath : resolve(distDirectory, 'index.html')
  const contentTypes = { '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' }
  response.writeHead(200, { 'Content-Type': contentTypes[extname(target)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' })
  createReadStream(target).pipe(response)
}

loadEnvironment()

const port = Number(process.env.PORT || 3001)
const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)

  if (url.pathname === '/api/health' && request.method === 'GET') {
    sendJson(response, 200, { ok: true, configured: aiConfigured(), provider: aiProvider() ?? 'none' })
    return
  }

  if (url.pathname === '/api/advice' && request.method === 'POST') {
    if (!aiConfigured()) {
      sendJson(response, 503, { error: 'The agriculture AI is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the project .env file.' })
      return
    }
    try {
      const body = await readJson(request)
      const payload = {
        question: requiredText(body.question, 'Question', 3000),
        crop: typeof body.crop === 'string' && body.crop.trim() ? body.crop.trim().slice(0, 80) : 'not specified',
        stage: typeof body.stage === 'string' && body.stage.trim() ? body.stage.trim().slice(0, 80) : 'not specified',
        region: typeof body.region === 'string' ? body.region.trim().slice(0, 120) : '',
        language: body.language === 'Bangla' ? 'Bangla' : 'English',
        image: null,
      }
      if (body.image !== null && body.image !== undefined) payload.image = validateImage(body.image)
      sendJson(response, 200, { answer: await requestAdvice(payload) })
    } catch (error) {
      sendJson(response, error.status || 502, { error: error.message || 'The agriculture advisor is unavailable.' })
    }
    return
  }

  if (url.pathname === '/api/analyze' && request.method === 'POST') {
    if (!aiConfigured()) {
      sendJson(response, 503, { error: 'Leaf analysis is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the project .env file.' })
      return
    }
    try {
      const body = await readJson(request)
      sendJson(response, 200, await analyzeLeaf({
        crop: requiredText(body.crop, 'Crop', 80),
        image: validateImage(body.image),
      }))
    } catch (error) {
      sendJson(response, error.status || 502, { error: error.message || 'Leaf analysis is unavailable.' })
    }
    return
  }

  if (url.pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API route not found.' })
    return
  }

  if (request.method === 'GET') {
    serveFrontend(response, url.pathname)
    return
  }

  sendJson(response, 405, { error: 'Method not allowed.' })
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Smart Agri Assistant server listening on http://localhost:${port}`)
})
