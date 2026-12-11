import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/database.js'
import { fakeVerifyGoogleCredential, createSignedInUser } from './helpers/auth.js'

const asked = []
const app = createApp({
  verifyGoogleCredential: fakeVerifyGoogleCredential,
  describeWord: async (input) => {
    asked.push(input)
    return { type: 'v', level: 'C1', phonetic: '/ˈmɪtɪɡeɪt/', meaning: 'giảm nhẹ', verbForms: 'mitigate – mitigated – mitigated', collocations: '', example: '', note: '' }
  },
  aiWordsPerDay: 2,
})

before(startTestDatabase)
beforeEach(async () => {
  await clearTestDatabase()
  asked.length = 0
})
after(stopTestDatabase)

test('POST /vocab-sets/ai-suggest returns a suggestion for the word in its sentence', async () => {
  const { authHeader } = await createSignedInUser()
  const response = await request(app).post('/api/vocab-sets/ai-suggest').set('Authorization', authHeader).send({ term: ' mitigate ', context: 'Trees mitigate heat.' })

  assert.equal(response.status, 200)
  assert.equal(response.body.suggestion.level, 'C1')
  assert.deepEqual(asked[0], { term: 'mitigate', context: 'Trees mitigate heat.' })
})

test('an empty term is a validation error; too many requests a day is 429 TOO_MANY_AI_WORDS', async () => {
  const { authHeader } = await createSignedInUser('busy')
  const empty = await request(app).post('/api/vocab-sets/ai-suggest').set('Authorization', authHeader).send({ term: '  ' })
  assert.equal(empty.status, 400)

  await request(app).post('/api/vocab-sets/ai-suggest').set('Authorization', authHeader).send({ term: 'a' })
  await request(app).post('/api/vocab-sets/ai-suggest').set('Authorization', authHeader).send({ term: 'b' })
  const third = await request(app).post('/api/vocab-sets/ai-suggest').set('Authorization', authHeader).send({ term: 'c' })
  assert.equal(third.status, 429)
  assert.equal(third.body.error.code, 'TOO_MANY_AI_WORDS')
})

test('words keep their phonetic and level when saved', async () => {
  const { authHeader } = await createSignedInUser('saver')
  const set = await request(app).post('/api/vocab-sets').set('Authorization', authHeader).send({ name: 'Env' })
  const added = await request(app)
    .post(`/api/vocab-sets/${set.body.set.id}/words`)
    .set('Authorization', authHeader)
    .send({ type: 'phrv', term: 'cut down on', meaning: 'cắt giảm', phonetic: '/kʌt daʊn ɒn/', level: 'B2', verbForms: 'cut down on – cut down on – cut down on' })
  assert.equal(added.status, 201)
  assert.equal(added.body.word.phonetic, '/kʌt daʊn ɒn/')
  assert.equal(added.body.word.level, 'B2')
  assert.equal(added.body.word.type, 'phrv')
})
