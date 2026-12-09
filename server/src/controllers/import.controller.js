import { AppError, validationError } from '../errors/AppError.js'
import { Test } from '../models/Test.js'
import { renumberQuestions } from '../utils/testContent.js'
import { toImportedTest } from '../utils/importTest.js'
import { IMPORT_TYPES } from '../services/aiImport.js'

// A full Reading test is about 15 pages; 10 MB stays under Gemini's 20 MB limit for files sent inline
export const IMPORT_MAX_BYTES = 10 * 1024 * 1024
const SKILLS = ['reading', 'listening']

// POST /api/tests/import — multipart form with `file` (PDF or .docx), `skill` and an optional `title`.
// Gemini reads the file; the result is saved as a draft that the teacher checks in the editor.
// `readTestFile` is passed in so tests can use a fake instead of Gemini.
export function importTest({ readTestFile, limiter }) {
  return async (request, response) => {
    const { skill, title = '' } = request.body ?? {}
    const file = request.file

    const problems = []
    if (!SKILLS.includes(skill)) problems.push({ field: 'skill', message: 'skill must be reading or listening' })
    if (!file) problems.push({ field: 'file', message: 'file is required' })
    else if (!Object.values(IMPORT_TYPES).includes(file.mimetype)) {
      problems.push({ field: 'file', message: 'file must be a PDF or a Word (.docx) file' })
    }
    if (problems.length > 0) throw validationError(problems)

    if (!limiter.allow(request.userId)) {
      throw new AppError(429, 'TOO_MANY_IMPORTS', 'You have imported too many files today, please try again tomorrow')
    }

    const reply = await readTestFile({ skill, mimeType: file.mimetype, buffer: file.buffer })
    const imported = toImportedTest(reply, { skill, title, fileName: file.originalname })
    if (imported.summary.questionCount === 0) {
      throw new AppError(422, 'IMPORT_EMPTY', 'No questions were found in the file')
    }

    const test = new Test({
      ownerId: request.userId,
      title: imported.title,
      skill,
      kind: imported.kind,
      durationMin: imported.durationMin,
      sections: imported.sections,
    })
    test.questionCount = renumberQuestions(test.sections)
    await test.save()

    response.status(201).json({ test, summary: imported.summary })
  }
}
