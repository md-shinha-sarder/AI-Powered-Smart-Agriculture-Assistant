import { aiConfigured, requestAdvice, requiredText, validateImage } from '../ai.js'
import { stripChemicalDosages } from '../services/safety-filter.js'
import { displayLanguage, HttpError, normalizeLanguage } from '../utils/http-error.js'

function detectMessageLanguage(text, requestedLanguage) {
  if (requestedLanguage) {
    return displayLanguage(normalizeLanguage(requestedLanguage))
  }
  return /[\u0980-\u09FF]/.test(text) ? 'Bangla' : 'English'
}

export async function handleChat(req, res, next) {
  try {
    const body = req.body || {}
    const message = requiredText(body.message ?? body.question, 'Message', 3000)
    const language = detectMessageLanguage(message, body.language ?? req.user?.preferred_language)

    if (!aiConfigured()) {
      throw new HttpError(
        503,
        'The agriculture AI is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the project .env file.',
      )
    }

    const historyLines = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .map((item) => `${item?.role === 'assistant' ? 'Assistant' : 'Farmer'}: ${String(item?.text ?? item?.content ?? '').slice(0, 300)}`)
          .join('\n')
      : ''

    const fullQuestion = historyLines ? `${historyLines}\nFarmer: ${message}` : message

    const payload = {
      question: fullQuestion,
      crop: typeof body.crop === 'string' && body.crop.trim() ? body.crop.trim().slice(0, 80) : 'not specified',
      stage: typeof body.stage === 'string' && body.stage.trim() ? body.stage.trim().slice(0, 80) : 'not specified',
      region: typeof body.region === 'string' ? body.region.trim().slice(0, 120) : '',
      language,
      image: null,
    }
    if (body.image !== null && body.image !== undefined) {
      payload.image = validateImage(body.image)
    }

    const rawAnswer = await requestAdvice(payload)
    const reply = stripChemicalDosages(rawAnswer)
    const outOfScope = /outside farming|not about farming|unrelated to agriculture|extension officer/i.test(reply)

    res.status(200).json({
      reply,
      answer: reply,
      language: language === 'Bangla' ? 'bn' : 'en',
      out_of_scope: outOfScope,
    })
  } catch (error) {
    next(error)
  }
}
