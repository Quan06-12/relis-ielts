import { AppError } from '../errors/AppError.js'
import { WORD_SCHEMA, buildWordPrompt, cleanWordReply } from '../utils/wordHelper.js'

// "AI tự điền" in the add-word form: Gemini (free tier) suggests the type, phonetic, CEFR level,
// meaning, verb forms, collocations, an example and a note. Returns ({ term, context }) => fields.
// Tests pass a fake instead, so they never call Google.
export function createGeminiWordHelper({
  apiKey = process.env.GEMINI_API_KEY,
  model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
} = {}) {
  return async function describeWord({ term, context = '' }) {
    if (!apiKey) {
      throw new AppError(502, 'AI_WORD_FAILED', 'The AI word helper is not configured on the server (GEMINI_API_KEY)')
    }

    let reply
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildWordPrompt(term, context) }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: WORD_SCHEMA, temperature: 0.3 },
        }),
        signal: AbortSignal.timeout(30_000),
      })
      if (!response.ok) throw new Error(`Gemini answered ${response.status}`)
      const data = await response.json()
      reply = JSON.parse(data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '')
    } catch (error) {
      console.error('Gemini word helper failed:', error.message)
      throw new AppError(502, 'AI_WORD_FAILED', 'Could not get a suggestion from the AI, please try again later')
    }
    return cleanWordReply(reply)
  }
}
