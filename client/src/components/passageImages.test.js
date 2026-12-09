import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countParagraphs, imagesAfter, chunksAtImages, placeOptions } from './passageImages.js'

const text = 'First para.\n\nSecond para.\nThird para.'
const figure = (afterParagraph) => ({ url: `https://x/${afterParagraph}.png`, afterParagraph })

test('countParagraphs counts non-empty lines', () => {
  assert.equal(countParagraphs(text), 3)
  assert.equal(countParagraphs(''), 0)
})

test('imagesAfter puts pictures placed past the end at the end', () => {
  const images = [figure(1), figure(9)]
  assert.deepEqual(imagesAfter(images, 1, 3), [figure(1)])
  assert.deepEqual(imagesAfter(images, 3, 3), [figure(9)])
})

test('chunksAtImages cuts after the right paragraph and keeps every character', () => {
  const chunks = chunksAtImages(text, [figure(1), figure(0)])
  assert.deepEqual(chunks.map((chunk) => [chunk.start, chunk.end, chunk.images.length]), [[0, 0, 1], [0, 12, 1], [12, 37, 0]])
  assert.equal(chunks.map((chunk) => text.slice(chunk.start, chunk.end)).join(''), text)
  assert.equal(text.slice(12, 37).startsWith('\nSecond'), true)
})

test('chunksAtImages with a picture after the last paragraph, or none', () => {
  const chunks = chunksAtImages(text, [figure(3)])
  assert.deepEqual(chunks.map((chunk) => [chunk.start, chunk.end, chunk.images.length]), [[0, 37, 1]])
  assert.deepEqual(chunksAtImages(text, []), [{ start: 0, end: 37, images: [] }])
})

test('placeOptions lists before the first paragraph and after each one', () => {
  assert.deepEqual(placeOptions(text).map((option) => option.label), ['Trước đoạn đầu tiên', 'Sau đoạn A', 'Sau đoạn B', 'Sau đoạn C'])
})
