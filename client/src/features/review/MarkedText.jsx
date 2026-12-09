import { splitByEvidence } from './reviewHelpers.js'
import { scrollWithinColumn } from '../attempt/scrollToQuestion.js'
import TestImage from '../../components/TestImage.jsx'
import { chunksAtImages } from '../../components/passageImages.js'

// A passage or transcript with the evidence of the selected question in yellow (US37).
// Line breaks typed in the editor are kept with `white-space: pre-wrap`.
// Pictures of a Reading passage sit between its paragraphs; they hold no text, so the text inside
// (read by WordPicker to find positions) is still exactly `text`.
export default function MarkedText({ text, evidence, images = [] }) {
  const chunks = chunksAtImages(text, images)
  const parts = splitByEvidence(text, evidence)

  return (
    <div className="marked-text-flow">
      {chunks.map((chunk) => (
        <div key={`${chunk.start}-${chunk.end}`}>
          {chunk.end > chunk.start && <div className="marked-text">{markedPiece(text, chunk, parts)}</div>}
          {chunk.images.map((image, index) => (
            <TestImage key={index} url={image.url} />
          ))}
        </div>
      ))}
    </div>
  )
}

// The text of one piece, with the part of the evidence that falls inside it in yellow.
// Only the piece holding the start of the evidence scrolls it into view.
function markedPiece(text, chunk, parts) {
  const piece = text.slice(chunk.start, chunk.end)
  if (!parts) return piece
  const markStart = parts.before.length
  const markEnd = markStart + parts.marked.length
  const start = Math.max(markStart, chunk.start)
  const end = Math.min(markEnd, chunk.end)
  if (start >= end) return piece
  const isFirst = start === markStart
  return (
    <>
      {text.slice(chunk.start, start)}
      <mark ref={isFirst ? (element) => scrollWithinColumn(element, { center: true }) : undefined}>{text.slice(start, end)}</mark>
      {text.slice(end, chunk.end)}
    </>
  )
}
