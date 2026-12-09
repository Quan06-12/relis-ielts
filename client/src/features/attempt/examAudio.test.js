import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allowedTime, formatAudioTime, loadPlayed, savePlayed, clearPlayed } from './examAudio.js'

// A tiny localStorage stand-in
function memoryStorage() {
  const data = new Map()
  return {
    get length() {
      return data.size
    },
    key: (index) => [...data.keys()][index] ?? null,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

test('allowedTime sends a seek back but lets normal playing through', () => {
  assert.equal(allowedTime(30, 80), 80) // moved back
  assert.equal(allowedTime(200, 80), 80) // moved forward
  assert.equal(allowedTime(80.4, 80), 80.4) // playing on
})

test('formatAudioTime', () => {
  assert.equal(formatAudioTime(125.9), '2:05')
  assert.equal(formatAudioTime(NaN), '0:00')
})

test('the place in each part is saved per attempt and cleared after submitting', () => {
  const storage = memoryStorage()
  savePlayed('a1', 0, 42.7, storage)
  savePlayed('a1', 1, 10, storage)
  savePlayed('a2', 0, 5, storage)
  assert.equal(loadPlayed('a1', 0, storage), 42)
  assert.equal(loadPlayed('a1', 3, storage), 0)

  clearPlayed('a1', storage)
  assert.equal(loadPlayed('a1', 0, storage), 0)
  assert.equal(loadPlayed('a1', 1, storage), 0)
  assert.equal(loadPlayed('a2', 0, storage), 5)
})
