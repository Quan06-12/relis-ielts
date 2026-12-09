// Pictures placed between the paragraphs of a Reading passage. Pure, unit tested.
// A paragraph is a non-empty line of the passage (as in the editor, which labels them A, B, C …).
// image.afterParagraph: 0 = before the first paragraph, 1 = after paragraph A, 2 = after B …
// Pictures live outside the text, so evidence, highlight and vocabulary positions never move.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

// How many paragraphs (non-empty lines) the text has
export function countParagraphs(text) {
  return (text ?? '').split('\n').filter((line) => line.trim() !== '').length
}

// Pictures that go after the given number of paragraphs. Pictures placed past the last paragraph
// (the passage got shorter) are shown at the end, so none is ever lost.
export function imagesAfter(images, paragraphsSoFar, paragraphTotal) {
  return (images ?? []).filter((image) => {
    const place = Math.min(Math.max(0, image.afterParagraph ?? 0), paragraphTotal)
    return place === paragraphsSoFar
  })
}

// The text cut into pieces where pictures go: [{ start, end, images }], pictures shown after each piece.
// The pieces cover the whole text in order, so their text joined back is the text itself.
export function chunksAtImages(text, images) {
  const value = text ?? ''
  const total = countParagraphs(value)
  const chunks = []
  let chunkStart = 0
  let seen = 0
  let position = 0

  const before = imagesAfter(images, 0, total)
  if (before.length > 0) chunks.push({ start: 0, end: 0, images: before })

  for (const line of value.split('\n')) {
    const lineEnd = position + line.length
    position = lineEnd + 1 // the "\n"
    if (line.trim() === '') continue
    seen += 1
    const here = imagesAfter(images, seen, total)
    if (here.length > 0) {
      // Cut after this line's "\n" so the next piece starts on a new line
      const end = Math.min(position, value.length)
      chunks.push({ start: chunkStart, end, images: here })
      chunkStart = end
    }
  }
  if (chunkStart < value.length || chunks.length === 0) chunks.push({ start: chunkStart, end: value.length, images: [] })
  return chunks
}

// Choices for "where does this picture go" in the editor: [{ value, label }]
export function placeOptions(text) {
  const total = countParagraphs(text)
  const options = [{ value: 0, label: 'Trước đoạn đầu tiên' }]
  for (let index = 1; index <= total; index += 1) {
    options.push({ value: index, label: `Sau đoạn ${LETTERS[index - 1] ?? index}` })
  }
  return options
}
