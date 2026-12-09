import { useEffect, useRef, useState } from 'react'
import { allowedTime, formatAudioTime, loadPlayed, savePlayed } from './examAudio.js'

// Exam style audio for a Listening part: play and pause only, at normal speed.
// There is no seek bar and no speed button; a seek from the keyboard or media keys is undone,
// and the place reached is kept, so a reload continues where the audio was instead of starting again.
export default function ExamAudioPlayer({ src, attemptId, partKey }) {
  const audio = useRef(null)
  const lastPlayed = useRef(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [hasEnded, setHasEnded] = useState(false)

  // A new part: start from where this part was left
  useEffect(() => {
    lastPlayed.current = loadPlayed(attemptId, partKey)
    setCurrent(lastPlayed.current)
    setIsPlaying(false)
    setHasEnded(false)
  }, [attemptId, partKey])

  function handleLoaded(event) {
    const element = event.currentTarget
    setDuration(element.duration)
    element.playbackRate = 1
    if (lastPlayed.current >= element.duration - 0.5) {
      setHasEnded(true)
    } else if (lastPlayed.current > 0) {
      element.currentTime = lastPlayed.current
    }
  }

  function handleTimeUpdate(event) {
    const element = event.currentTarget
    if (element.seeking) return
    lastPlayed.current = element.currentTime
    setCurrent(element.currentTime)
    savePlayed(attemptId, partKey, element.currentTime)
  }

  // Undo any jump that is not normal playing
  function handleSeeking(event) {
    const element = event.currentTarget
    const target = allowedTime(element.currentTime, lastPlayed.current)
    if (target !== element.currentTime) element.currentTime = target
  }

  function handleEnded() {
    setIsPlaying(false)
    setHasEnded(true)
    savePlayed(attemptId, partKey, duration)
  }

  function togglePlay() {
    const element = audio.current
    if (!element || hasEnded) return
    if (element.paused) element.play().catch(() => setIsPlaying(false))
    else element.pause()
  }

  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0

  return (
    <div className="audio-player exam-audio">
      <audio
        key={src}
        ref={audio}
        src={src}
        preload="auto"
        onLoadedMetadata={handleLoaded}
        onTimeUpdate={handleTimeUpdate}
        onSeeking={handleSeeking}
        onRateChange={(event) => {
          event.currentTarget.playbackRate = 1
        }}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
      />
      <button type="button" className="exam-play" onClick={togglePlay} disabled={hasEnded} aria-label={isPlaying ? 'Tạm dừng' : 'Phát audio'}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          {isPlaying ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>
      <div className="exam-progress" role="progressbar" aria-label="Tiến độ audio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <span className="exam-time">
        {hasEnded ? 'Đã phát hết' : `${formatAudioTime(current)} / ${formatAudioTime(duration)}`}
      </span>
      <span className="exam-rule">Chế độ thi thật: không tua, tốc độ 1.0x</span>
    </div>
  )
}
