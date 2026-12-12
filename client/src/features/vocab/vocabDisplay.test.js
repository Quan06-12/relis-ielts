import { test } from 'node:test'
import assert from 'node:assert/strict'
import { typeInfo, wordCountLabel, previewLabel, filterWords, wordForm } from './vocabDisplay.js'

test('wordCountLabel and previewLabel', () => {
  assert.equal(wordCountLabel(0), '0 từ')
  assert.equal(wordCountLabel(1), '1 từ')
  assert.equal(wordCountLabel(5), '5 từ')
  assert.equal(previewLabel(['a', 'b']), 'a · b')
  assert.equal(previewLabel([]), 'Chưa có từ nào')
})

test('typeInfo falls back to "Khác"', () => {
  assert.equal(typeInfo('adj').label, 'Tính từ')
  assert.equal(typeInfo('zzz').label, 'Khác')
})

test('filterWords searches term, meaning and note, without accents', () => {
  const words = [
    { term: 'sustainable', meaning: 'bền vững', note: '' },
    { term: 'emission', meaning: 'khí thải', note: 'số nhiều' },
  ]
  assert.deepEqual(filterWords(words, 'SUST').map((word) => word.term), ['sustainable'])
  assert.deepEqual(filterWords(words, 'ben vung').map((word) => word.term), ['sustainable'])
  assert.deepEqual(filterWords(words, 'nhieu').map((word) => word.term), ['emission'])
  assert.equal(filterWords(words, '  ').length, 2)
})

test('wordForm starts as a noun and copies a word being edited', () => {
  assert.equal(wordForm().type, 'n')
  assert.equal(wordForm({ type: 'v', term: 'go', meaning: 'đi', verbForms: 'went' }).verbForms, 'went')
})

test('a word and its phrase share a colour family, in two shades', async () => {
  const { typeClass, levelClass, hasVerbForms } = await import('./vocabDisplay.js')
  assert.equal(typeClass('v'), 'word-type verb word')
  assert.equal(typeClass('phrv'), 'word-type verb phrase')
  assert.equal(typeClass('np'), 'word-type noun phrase')
  assert.equal(typeClass('nope'), 'word-type other word')
  assert.equal(levelClass('C1'), 'level-badge band-c')
  assert.equal(levelClass(''), '')
  assert.equal(hasVerbForms('phrv'), true)
  assert.equal(hasVerbForms('n'), false)
})

test('withSuggestion fills the form but keeps the term and the example from the passage', async () => {
  const { withSuggestion } = await import('./vocabDisplay.js')
  const form = { term: 'mitigate', type: 'other', meaning: '', example: 'Trees mitigate heat.', level: '' }
  const merged = withSuggestion(form, { term: 'MITIGATE', type: 'v', level: 'C1', meaning: 'giảm nhẹ', example: 'AI example.' })
  assert.equal(merged.term, 'mitigate')
  assert.equal(merged.type, 'v')
  assert.equal(merged.level, 'C1')
  assert.equal(merged.example, 'Trees mitigate heat.')
  assert.equal(withSuggestion({ ...form, example: '' }, { example: 'AI example.' }).example, 'AI example.')
})
