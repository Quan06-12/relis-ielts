import { canSpeak, speak } from './speak.js'

// A small speaker button that reads the word aloud
export default function SpeakButton({ text, className = 'speak-button' }) {
  if (!canSpeak()) return null
  return (
    <button
      type="button"
      className={className}
      aria-label={`Nghe phát âm "${text}"`}
      title="Nghe phát âm"
      onClick={(event) => {
        event.stopPropagation() // inside a flashcard: do not flip it
        speak(text)
      }}
    >
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
      </svg>
    </button>
  )
}
