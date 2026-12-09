import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toImportedTest, locateQuote, buildImportPrompt } from '../src/utils/importTest.js'

const PASSAGE = 'A  Bees live in cities.\nB  Parks and gardens give them “plenty” of flowers.\nC  Hives on roofs are common now.'

function reply(groups, extra = {}) {
  return { title: 'Cam 18 Test 1', sections: [{ title: 'Urban bees', text: PASSAGE, groups }], ...extra }
}

test('paragraph letters are dropped and evidence is found despite quotes and spaces', () => {
  const { sections } = toImportedTest(
    reply([{ type: 'tfng', instruction: 'Do the statements agree…', questions: [{ prompt: 'Bees prefer the countryside.', answers: ['false'], evidence: 'Bees live in   cities.' }] }]),
    { skill: 'reading' },
  )
  assert.equal(sections[0].passage.split('\n')[0], 'Bees live in cities.')
  const question = sections[0].groups[0].questions[0]
  assert.deepEqual(question.options, ['TRUE', 'FALSE', 'NOT GIVEN'])
  assert.deepEqual(question.answers, ['FALSE'])
  assert.equal(sections[0].passage.slice(question.evidence.start, question.evidence.end), 'Bees live in cities.')
})

test('choice answers given as letters point to the full option', () => {
  const { sections } = toImportedTest(
    reply([
      { type: 'mcq', instruction: 'Choose A, B or C.', questions: [{ prompt: 'Where are hives?', options: ['A. parks', 'B. roofs', 'C. farms'], answers: ['B'], evidence: 'Hives on roofs are common now.' }] },
      { type: 'matching', instruction: 'Match.', options: ['i. Flowers', 'ii. Roofs'], questions: [{ prompt: 'Paragraph B', answers: ['i'] }, { prompt: 'Paragraph C', answers: ['Roofs'] }] },
      { type: 'multi_select', instruction: 'Choose TWO.', questions: [{ prompt: 'Which TWO?', options: ['A. x', 'B. y', 'C. z'], answers: ['A', 'C', 'A'] }] },
    ]),
    { skill: 'reading' },
  )
  const [mcq, matching, multi] = sections[0].groups
  assert.deepEqual(mcq.questions[0].answers, ['B. roofs'])
  assert.deepEqual(matching.questions.map((question) => question.answers), [['i. Flowers'], ['ii. Roofs']])
  assert.deepEqual(matching.questions[0].options, ['i. Flowers', 'ii. Roofs'])
  assert.deepEqual(multi.questions[0].answers, ['A. x', 'C. z'])
})

test('gap questions get a gap and split alternatives; no answer key means empty answers', () => {
  const { sections, summary } = toImportedTest(
    reply([
      { type: 'completion', instruction: 'ONE WORD ONLY.', questions: [{ prompt: 'Bees find food in', answers: ['parks / gardens'] }, { prompt: 'Hives are on ____.', answers: [] }] },
    ]),
    { skill: 'reading' },
  )
  const [first, second] = sections[0].groups[0].questions
  assert.equal(first.prompt, 'Bees find food in ____')
  assert.deepEqual(first.answers, ['parks', 'gardens'])
  assert.equal(second.prompt, 'Hives are on ____.')
  assert.deepEqual(second.answers, [])
  assert.deepEqual(summary, { questionCount: 2, sectionCount: 1, withoutAnswer: 1, withoutEvidence: 1 })
})

test('kind, time and title come from the number of sections and the file', () => {
  const section = { title: '', text: 'x', groups: [{ type: 'short_answer', instruction: '', questions: [{ prompt: 'Q?', answers: [] }] }] }
  const full = toImportedTest({ title: '', sections: [section, section, section] }, { skill: 'reading', fileName: 'cam_18-test1.pdf' })
  assert.equal(full.kind, 'full')
  assert.equal(full.durationMin, 60)
  assert.equal(full.title, 'cam 18 test1')
  assert.equal(full.sections[1].title, 'Passage 2')

  const part = toImportedTest({ title: 'Part 2 practice', sections: [section] }, { skill: 'listening', title: '  ' })
  assert.equal(part.kind, 'single')
  assert.equal(part.durationMin, 10)
  assert.equal(part.title, 'Part 2 practice')
  assert.equal(part.sections[0].transcript, 'x')
})

test('unknown types and empty questions are tidied up', () => {
  const { sections } = toImportedTest(
    reply([{ type: 'essay', instruction: '', questions: [{ prompt: '', answers: [] }, { prompt: 'Why?', answers: ['because'] }] }, { type: 'mcq', instruction: '', questions: [] }]),
    { skill: 'reading' },
  )
  assert.equal(sections[0].groups.length, 1)
  assert.equal(sections[0].groups[0].type, 'short_answer')
  assert.equal(sections[0].groups[0].questions.length, 1)
})

test('locateQuote returns null when the quote is not in the text', () => {
  assert.equal(locateQuote('Some text here.', 'not there at all'), null)
  assert.equal(locateQuote('Some text here.', ''), null)
})

test('the prompt tells Gemini never to answer the questions itself', () => {
  assert.match(buildImportPrompt('reading'), /Never answer the questions yourself/)
  assert.match(buildImportPrompt('listening'), /transcript/)
})
