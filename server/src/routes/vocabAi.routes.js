import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { AppError, validationError } from '../errors/AppError.js'
import { createRateLimit } from '../utils/rateLimit.js'

// POST /api/vocab-sets/ai-suggest — { term, context? } → { suggestion }
// The free Gemini quota is shared, so each user may ask `perDay` times a day.
export function createVocabAiRoutes({ describeWord, perDay = 60 }) {
  const limiter = createRateLimit({ max: perDay, windowMs: 24 * 60 * 60 * 1000 })
  const router = Router()

  router.post('/', requireAuth, async (request, response) => {
    const term = typeof request.body?.term === 'string' ? request.body.term.trim() : ''
    const context = typeof request.body?.context === 'string' ? request.body.context.trim().slice(0, 500) : ''
    if (term === '' || term.length > 80) {
      throw validationError([{ field: 'term', message: 'term is required (at most 80 characters)' }])
    }
    if (!limiter.allow(request.userId)) {
      throw new AppError(429, 'TOO_MANY_AI_WORDS', 'You have used the AI word helper too often today')
    }
    const suggestion = await describeWord({ term, context })
    response.json({ suggestion })
  })

  return router
}
