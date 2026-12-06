export function notFoundHandler(req, res) {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error)
    return
  }

  // Malformed JSON payload from express.json()
  if (error?.type === 'entity.parse.failed' || (error instanceof SyntaxError && error.status === 400 && 'body' in error)) {
    res.status(400).json({ error: 'Send a valid JSON request body.' })
    return
  }

  // Request body exceeds JSON or Multer limits
  if (error?.type === 'entity.too.large' || error?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'Uploaded file or request payload is too large (max 5 MB).' })
    return
  }

  // Multer upload validation errors
  if (error?.name === 'MulterError') {
    res.status(400).json({ error: error.message || 'Invalid multipart file upload.' })
    return
  }

  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500

  if (status >= 500 && status !== 503) {
    console.error('[api-error]', error)
  }

  const payload = {
    error: status === 500 && !error?.expose
      ? 'Internal server error.'
      : (error?.message || 'Request failed.'),
  }
  if (error?.details !== undefined && status < 500) {
    payload.details = error.details
  }

  res.status(status).json(payload)
}
