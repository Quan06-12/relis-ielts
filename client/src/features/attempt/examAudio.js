// Exam style for Listening: the audio cannot be moved back or sped up. Pure helpers, unit tested.
// The place reached in each part is kept in the browser, so reloading the page does not start the audio again.

const PREFIX = 'relis:exam-audio:'
const keyFor = (attemptId, partKey) => `${PREFIX}${attemptId}:${partKey}`

// A jump of more than this many seconds is a seek, not normal playing
const JUMP_SECONDS = 1.5

// Where the audio should be after the browser reports a seek: back to the last place it played to,
// unless the change is a small step of normal playing
export function allowedTime(requested, lastPlayed) {
  return Math.abs(requested - lastPlayed) > JUMP_SECONDS ? lastPlayed : requested
}

// "2:05 / 4:30"
export function formatAudioTime(seconds) {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export function loadPlayed(attemptId, partKey, storage = window.localStorage) {
  try {
    const value = Number(storage.getItem(keyFor(attemptId, partKey)))
    return Number.isFinite(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

export function savePlayed(attemptId, partKey, seconds, storage = window.localStorage) {
  try {
    storage.setItem(keyFor(attemptId, partKey), String(Math.floor(seconds)))
  } catch {
    // Private browsing: the place is simply not kept
  }
}

// After submitting, forget every part of this attempt
export function clearPlayed(attemptId, storage = window.localStorage) {
  try {
    const keys = []
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(`${PREFIX}${attemptId}:`)) keys.push(key)
    }
    keys.forEach((key) => storage.removeItem(key))
  } catch {
    // nothing to clear
  }
}
