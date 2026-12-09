import mammoth from 'mammoth'
import { AppError } from '../errors/AppError.js'
import { IMPORT_SCHEMA, buildImportPrompt } from '../utils/importTest.js'

export const IMPORT_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

// The text of a Word file (pictures and layout are dropped). Gemini does not read .docx itself.
export async function wordToText(buffer) {
  const { value } = await mammoth.extractRawText({ buffer })
  return value
}

// Reads a test file with Gemini (free tier). Returns a function ({ skill, mimeType, buffer }) => reply,
// where reply follows IMPORT_SCHEMA. Tests pass a fake instead, so they never call Google.
export function createGeminiImporter({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_IMPORT_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  toText = wordToText,
} = {}) {
  return async function readTestFile({ skill, mimeType, buffer }) {
    if (!apiKey) {
      throw new AppError(502, 'AI_IMPORT_FAILED', 'Importing files is not configured on the server (GEMINI_API_KEY)')
    }

    // A PDF goes to Gemini as it is (it reads scanned pages too); a Word file goes as its text
    let filePart
    if (mimeType === IMPORT_TYPES.pdf) {
      filePart = { inlineData: { mimeType, data: buffer.toString('base64') } }
    } else {
      const content = (await toText(buffer)).trim()
      if (content === '') throw new AppError(422, 'IMPORT_EMPTY', 'No text was found in the file')
      filePart = { text: `Test document:\n<<<\n${content}\n>>>` }
    }

    let reply
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [filePart, { text: buildImportPrompt(skill) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: IMPORT_SCHEMA,
            temperature: 0,
            maxOutputTokens: 32768,
          },
        }),
        signal: AbortSignal.timeout(170_000),
      })
      if (!response.ok) {
        // 429 = free quota used up; other codes = wrong key, model name, file Google cannot read, or Google is down
        throw new Error(`Gemini answered ${response.status}`)
      }
      const data = await response.json()
      reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('')
    } catch (error) {
      console.error('Gemini import failed:', error.message)
      throw new AppError(502, 'AI_IMPORT_FAILED', 'Could not read the file with the AI, please try again later')
    }

    try {
      return JSON.parse(reply)
    } catch (error) {
      console.error('Gemini import reply could not be read:', error.message)
      throw new AppError(502, 'AI_IMPORT_FAILED', 'The AI reply could not be read, please try again')
    }
  }
}
