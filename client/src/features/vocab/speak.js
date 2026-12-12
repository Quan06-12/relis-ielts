// Reads a word aloud with the browser's own voice (free, no server). Prefers a British voice.
export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speak(text) {
  if (!canSpeak() || !text) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'en-GB'
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang === 'en-GB') ?? window.speechSynthesis.getVoices().find((item) => item.lang.startsWith('en'))
  if (voice) utterance.voice = voice
  utterance.rate = 0.9
  window.speechSynthesis.speak(utterance)
}
