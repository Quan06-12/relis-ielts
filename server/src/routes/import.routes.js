import { Router } from 'express'
import multer from 'multer'
import { requireAuth, refuseGuests } from '../middleware/requireAuth.js'
import { AppError } from '../errors/AppError.js'
import { importTest, IMPORT_MAX_BYTES } from '../controllers/import.controller.js'
import { createRateLimit } from '../utils/rateLimit.js'

const readSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMPORT_MAX_BYTES, files: 1 },
  defParamCharset: 'utf8', // keep Vietnamese file names readable
}).single('file')

function receiveFile(request, response, next) {
  readSingleFile(request, response, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'FILE_TOO_LARGE', `File must be at most ${IMPORT_MAX_BYTES / 1024 / 1024} MB`))
    }
    next(error)
  })
}

// POST /api/tests/import — Google accounts only: the free Gemini quota is shared by everyone,
// so each user may import at most `perDay` files a day.
export function createImportRoutes({ readTestFile, perDay = 10 }) {
  const limiter = createRateLimit({ max: perDay, windowMs: 24 * 60 * 60 * 1000 })
  const router = Router()
  router.post('/', requireAuth, refuseGuests, receiveFile, importTest({ readTestFile, limiter }))
  return router
}
