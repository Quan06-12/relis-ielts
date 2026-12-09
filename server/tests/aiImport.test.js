import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { createGeminiImporter, IMPORT_TYPES } from '../src/services/aiImport.js'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

function fakeFetch(status, body) {
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push({ url, body: JSON.parse(options.body), headers: options.headers })
    return { ok: status === 200, status, json: async () => body }
  }
  return requests
}

const answer = (text) => ({ candidates: [{ content: { parts: [{ text }] } }] })

test('without an API key the server answers AI_IMPORT_FAILED', async () => {
  const read = createGeminiImporter({ apiKey: '' })
  await assert.rejects(read({ skill: 'reading', mimeType: IMPORT_TYPES.pdf, buffer: Buffer.from('x') }), { code: 'AI_IMPORT_FAILED' })
})

test('a PDF is sent as a document with the JSON schema; the reply is parsed', async () => {
  const requests = fakeFetch(200, answer('{"title":"T","sections":[]}'))
  const read = createGeminiImporter({ apiKey: 'test-key', model: 'gemini-test' })

  const reply = await read({ skill: 'reading', mimeType: IMPORT_TYPES.pdf, buffer: Buffer.from('%PDF') })

  assert.deepEqual(reply, { title: 'T', sections: [] })
  const { url, body, headers } = requests[0]
  assert.match(url, /models\/gemini-test:generateContent$/)
  assert.equal(headers['x-goog-api-key'], 'test-key')
  assert.deepEqual(body.contents[0].parts[0], { inlineData: { mimeType: 'application/pdf', data: Buffer.from('%PDF').toString('base64') } })
  assert.equal(body.generationConfig.responseMimeType, 'application/json')
  assert.equal(body.generationConfig.responseSchema.type, 'OBJECT')
})

test('a Word file is sent as its text; an empty one is IMPORT_EMPTY', async () => {
  const requests = fakeFetch(200, answer('{"title":"","sections":[]}'))
  const read = createGeminiImporter({ apiKey: 'k', toText: async () => 'Questions 1-5\nBees live in cities.' })
  await read({ skill: 'listening', mimeType: IMPORT_TYPES.docx, buffer: Buffer.from('docx') })
  assert.match(requests[0].body.contents[0].parts[0].text, /Bees live in cities\./)

  const empty = createGeminiImporter({ apiKey: 'k', toText: async () => '   ' })
  await assert.rejects(empty({ skill: 'reading', mimeType: IMPORT_TYPES.docx, buffer: Buffer.from('docx') }), { code: 'IMPORT_EMPTY' })
})

test('a Gemini error or a reply that is not JSON is AI_IMPORT_FAILED', async () => {
  fakeFetch(429, {})
  const read = createGeminiImporter({ apiKey: 'k' })
  await assert.rejects(read({ skill: 'reading', mimeType: IMPORT_TYPES.pdf, buffer: Buffer.from('x') }), { code: 'AI_IMPORT_FAILED' })

  fakeFetch(200, answer('not json'))
  await assert.rejects(read({ skill: 'reading', mimeType: IMPORT_TYPES.pdf, buffer: Buffer.from('x') }), { code: 'AI_IMPORT_FAILED' })
})
