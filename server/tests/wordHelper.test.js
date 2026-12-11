import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { buildWordPrompt, cleanWordReply } from '../src/utils/wordHelper.js'
import { createGeminiWordHelper } from '../src/services/aiWord.js'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

test('the prompt names the word and the sentence it comes from', () => {
  const prompt = buildWordPrompt('mitigate', 'Trees help to mitigate the heat.')
  assert.match(prompt, /"mitigate"/)
  assert.match(prompt, /Trees help to mitigate the heat\./)
  assert.doesNotMatch(buildWordPrompt('mitigate'), /appears in this sentence/)
})

test('cleanWordReply keeps known values, adds slashes to the phonetic and drops verb forms of nouns', () => {
  const fields = cleanWordReply({ type: 'n', level: 'c1', phonetic: 'ˌbaɪəʊdaɪˈvɜːsəti', meaning: ' đa dạng sinh học ', verbForms: 'x', collocations: 'protect biodiversity', example: 'E.', note: 'N.' })
  assert.equal(fields.type, 'n')
  assert.equal(fields.level, 'C1')
  assert.equal(fields.phonetic, '/ˌbaɪəʊdaɪˈvɜːsəti/')
  assert.equal(fields.meaning, 'đa dạng sinh học')
  assert.equal(fields.verbForms, '')

  const unknown = cleanWordReply({ type: 'gerund', level: 'Z', phonetic: '/x/' })
  assert.equal(unknown.type, 'other')
  assert.equal(unknown.level, '')
  assert.equal(unknown.phonetic, '/x/')
})

test('the Gemini helper sends the schema and returns cleaned fields; errors are AI_WORD_FAILED', async () => {
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push(JSON.parse(options.body))
    const text = JSON.stringify({ type: 'phrv', level: 'B1', phonetic: '/ɡɪv ʌp/', meaning: 'từ bỏ', verbForms: 'give up – gave up – given up', collocations: 'give up smoking', example: 'She gave up.', note: '= quit' })
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
  }
  const describe = createGeminiWordHelper({ apiKey: 'k' })
  const fields = await describe({ term: 'give up', context: '' })
  assert.equal(fields.verbForms, 'give up – gave up – given up')
  assert.equal(requests[0].generationConfig.responseSchema.type, 'OBJECT')

  globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) })
  await assert.rejects(describe({ term: 'x' }), { code: 'AI_WORD_FAILED' })
  await assert.rejects(createGeminiWordHelper({ apiKey: '' })({ term: 'x' }), { code: 'AI_WORD_FAILED' })
})
