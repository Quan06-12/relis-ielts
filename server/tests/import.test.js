import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { startTestDatabase, clearTestDatabase, stopTestDatabase } from './helpers/database.js'
import { fakeVerifyGoogleCredential, createSignedInUser } from './helpers/auth.js'

// Fake Gemini: remembers what it was asked and answers with one passage and two questions
const calls = []
async function fakeReadTestFile(input) {
  calls.push(input)
  return {
    title: 'Urban bees',
    sections: [
      {
        title: 'Passage 1',
        text: 'Bees live in cities.\nHives on roofs are common now.',
        groups: [
          { type: 'tfng', instruction: 'TRUE, FALSE or NOT GIVEN?', questions: [{ prompt: 'Bees avoid cities.', answers: ['FALSE'], evidence: 'Bees live in cities.' }] },
          { type: 'completion', instruction: 'ONE WORD ONLY.', questions: [{ prompt: 'Hives are often on ____.', answers: [] }] },
        ],
      },
    ],
  }
}

const app = createApp({ verifyGoogleCredential: fakeVerifyGoogleCredential, readTestFile: fakeReadTestFile, importsPerDay: 2 })
const PDF = { filename: 'đề thi.pdf', contentType: 'application/pdf' }

before(startTestDatabase)
beforeEach(async () => {
  await clearTestDatabase()
  calls.length = 0
})
after(stopTestDatabase)

function sendFile(authHeader, file = Buffer.from('%PDF-1.4 fake'), options = PDF, skill = 'reading') {
  return request(app).post('/api/tests/import').set('Authorization', authHeader).field('skill', skill).attach('file', file, options)
}

test('importing a PDF creates a draft with the questions, evidence and a summary', async () => {
  const { authHeader } = await createSignedInUser()

  const response = await sendFile(authHeader)

  assert.equal(response.status, 201)
  assert.equal(calls[0].mimeType, 'application/pdf')
  assert.equal(calls[0].skill, 'reading')
  const { test: created, summary } = response.body
  assert.equal(created.status, 'draft')
  assert.equal(created.title, 'Urban bees')
  assert.equal(created.kind, 'single')
  assert.equal(created.questionCount, 2)
  assert.deepEqual(created.sections[0].groups[0].questions[0].evidence, { start: 0, end: 20 })
  assert.deepEqual(summary, { questionCount: 2, sectionCount: 1, withoutAnswer: 1, withoutEvidence: 0 })

  // The draft opens in the editor like any other test
  const opened = await request(app).get(`/api/tests/${created.id}`).set('Authorization', authHeader)
  assert.equal(opened.status, 200)
})

test('a file that is not a PDF or Word file, or a missing skill, is a validation error', async () => {
  const { authHeader } = await createSignedInUser()

  const wrongType = await sendFile(authHeader, Buffer.from('hi'), { filename: 'notes.txt', contentType: 'text/plain' })
  assert.equal(wrongType.status, 400)
  assert.equal(wrongType.body.error.code, 'VALIDATION_ERROR')

  const noSkill = await request(app).post('/api/tests/import').set('Authorization', authHeader).attach('file', Buffer.from('%PDF'), PDF)
  assert.deepEqual(noSkill.body.error.details.map((detail) => detail.field), ['skill'])
  assert.equal(calls.length, 0)
})

test('guests cannot import files: 403 GUEST_NOT_ALLOWED', async () => {
  const guest = await request(app).post('/api/auth/guest')
  const response = await sendFile(`Bearer ${guest.body.token}`)
  assert.equal(response.status, 403)
  assert.equal(response.body.error.code, 'GUEST_NOT_ALLOWED')
})

test('each user may import a limited number of files a day: 429 TOO_MANY_IMPORTS', async () => {
  const { authHeader } = await createSignedInUser('heavy')
  assert.equal((await sendFile(authHeader)).status, 201)
  assert.equal((await sendFile(authHeader)).status, 201)

  const third = await sendFile(authHeader)
  assert.equal(third.status, 429)
  assert.equal(third.body.error.code, 'TOO_MANY_IMPORTS')
})

test('a file in which the AI finds no question returns 422 IMPORT_EMPTY', async () => {
  const emptyApp = createApp({ verifyGoogleCredential: fakeVerifyGoogleCredential, readTestFile: async () => ({ title: '', sections: [] }) })
  const { authHeader } = await createSignedInUser()
  const response = await request(emptyApp).post('/api/tests/import').set('Authorization', authHeader).field('skill', 'reading').attach('file', Buffer.from('%PDF'), PDF)
  assert.equal(response.status, 422)
  assert.equal(response.body.error.code, 'IMPORT_EMPTY')
})
