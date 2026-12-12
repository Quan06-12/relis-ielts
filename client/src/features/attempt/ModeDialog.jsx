import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTestForPlay } from '../../api/tests.js'
import { startAttempt } from '../../api/attempts.js'
import { getErrorMessage } from '../../api/errorMessages.js'
import { timeChoices, audioMinutes } from './timeOptions.js'
import { clearHighlights, clearNotes } from './highlights.js'
import { clearPlayed } from './examAudio.js'
import './ModeDialog.css'

// "Choose mode" dialog before a test starts (US24, US25, US26):
// full test or some sections, how many minutes, and practice or exam style.
// classId is given when the test is opened from a class library (US22),
// assignmentId when it is homework with a deadline (US44).
// replaceAttemptId: opened from "Làm lại" on an unfinished attempt; starting deletes that attempt.
export default function ModeDialog({ testId, classId = null, assignmentId = null, replaceAttemptId = null, onClose }) {
  const navigate = useNavigate()
  const [test, setTest] = useState(null)
  const [isFullTest, setIsFullTest] = useState(true)
  const [chosenSections, setChosenSections] = useState([0])
  const [minutes, setMinutes] = useState(null)
  const [style, setStyle] = useState('practice') // 'practice' | 'exam'
  const [error, setError] = useState('')
  const [unfinishedAttemptId, setUnfinishedAttemptId] = useState(replaceAttemptId)

  useEffect(() => {
    getTestForPlay(testId)
      .then((loadedTest) => {
        setTest(loadedTest)
        // A single-passage test has nothing to choose: it is always "some sections"
        setIsFullTest(loadedTest.kind === 'full')
      })
      .catch((loadError) => setError(getErrorMessage(loadError)))
  }, [testId])

  if (!test) {
    return <Dialog onClose={onClose}>{error ? <p className="mode-error">{error}</p> : <p>Đang tải đề…</p>}</Dialog>
  }

  const sectionIndexes = isFullTest ? test.sections.map((_, index) => index) : chosenSections
  const time = timeChoices(test.skill, isFullTest, sectionIndexes.length)
  const selectedMinutes = time.choices.includes(minutes) ? minutes : time.default
  const sectionWord = test.skill === 'reading' ? 'Passage' : 'Part'
  // US26: warn (but still allow) when the time is shorter than the audio of the chosen parts
  const audioLength = test.skill === 'listening' ? audioMinutes(test.sections, sectionIndexes) : null
  const isShorterThanAudio = audioLength !== null && selectedMinutes < audioLength

  function toggleSection(index) {
    const next = chosenSections.includes(index) ? chosenSections.filter((item) => item !== index) : [...chosenSections, index]
    setChosenSections(next.sort((a, b) => a - b))
  }

  // restart = true: "Làm lại từ đầu" deletes the unfinished attempt and starts a new one
  async function handleStart(restart = false) {
    setError('')
    try {
      const mode = { type: isFullTest ? 'full' : 'parts', sectionIndexes, timeLimitMin: selectedMinutes, style }
      const { attempt } = await startAttempt(test.id, mode, classId, assignmentId, { restart })
      if (restart && unfinishedAttemptId) {
        // Forget what the browser kept for the old attempt
        clearHighlights(unfinishedAttemptId)
        clearNotes(unfinishedAttemptId)
        clearPlayed(unfinishedAttemptId)
      }
      navigate(`/attempts/${attempt.id}`)
    } catch (startError) {
      // An unfinished attempt already exists: offer to continue it (US33)
      if (startError.response?.data?.error?.code === 'ATTEMPT_IN_PROGRESS') {
        setUnfinishedAttemptId(startError.response.data.error.details.attemptId)
      } else {
        setError(getErrorMessage(startError))
      }
    }
  }

  return (
    <Dialog onClose={onClose}>
      <h2>{test.title}</h2>

      {test.kind === 'full' && (
        <div className="mode-choice">
          <label>
            <input type="radio" checked={isFullTest} onChange={() => setIsFullTest(true)} /> Làm full đề (có band)
          </label>
          <label>
            <input type="radio" checked={!isFullTest} onChange={() => setIsFullTest(false)} /> Luyện từng phần
          </label>
        </div>
      )}

      {!isFullTest && test.sections.length > 1 && (
        <fieldset className="mode-sections">
          <legend>Chọn phần muốn làm</legend>
          {test.sections.map((section, index) => (
            <label key={index}>
              <input type="checkbox" checked={chosenSections.includes(index)} onChange={() => toggleSection(index)} />
              {sectionWord} {index + 1} · {countQuestions(section)} câu
            </label>
          ))}
        </fieldset>
      )}

      <fieldset className="mode-styles">
        <legend>Chế độ</legend>
        <label className={style === 'practice' ? 'mode-style practice selected' : 'mode-style practice'}>
          <input type="radio" name="mode-style" checked={style === 'practice'} onChange={() => setStyle('practice')} />
          <strong>Luyện tập</strong>
          <span>{test.skill === 'listening' ? 'Nền ngà dịu mắt, tua audio và đổi tốc độ thoải mái' : 'Nền ngà dịu mắt như giấy, đọc lâu không mỏi'}</span>
        </label>
        <label className={style === 'exam' ? 'mode-style exam selected' : 'mode-style exam'}>
          <input type="radio" name="mode-style" checked={style === 'exam'} onChange={() => setStyle('exam')} />
          <strong>Thi thật</strong>
          <span>{test.skill === 'listening' ? 'Nền trắng như phòng thi, audio không tua được, tốc độ 1.0x' : 'Nền trắng như màn hình thi trên máy'}</span>
        </label>
      </fieldset>

      <label className="mode-time">
        Thời gian
        <select value={selectedMinutes} onChange={(event) => setMinutes(Number(event.target.value))}>
          {time.choices.map((choice) => (
            <option key={choice} value={choice}>{choice} phút</option>
          ))}
        </select>
      </label>

      {isShorterThanAudio && (
        <p className="mode-warning" role="status">
          Thời gian bạn chọn ({selectedMinutes} phút) ngắn hơn tổng độ dài audio ({audioLength} phút), có thể không nghe hết.
        </p>
      )}

      {unfinishedAttemptId && !replaceAttemptId && (
        <div className="mode-unfinished">
          <p>
            Bạn đang làm dở đề này.
            <small>Làm lại từ đầu sẽ xoá lần đang làm dở, không tính kết quả.</small>
          </p>
          <div className="mode-unfinished-actions">
            <button type="button" className="secondary-button" onClick={() => handleStart(true)}>
              Làm lại từ đầu
            </button>
            <button type="button" className="primary-button" onClick={() => navigate(`/attempts/${unfinishedAttemptId}`)}>
              Làm tiếp
            </button>
          </div>
        </div>
      )}

      {replaceAttemptId && <p className="mode-warning">Lần đang làm dở sẽ bị xoá và không tính kết quả.</p>}

      {error && <p className="mode-error" role="alert">{error}</p>}

      <div className="dialog-actions">
        <button type="button" className="secondary-button" onClick={onClose}>Huỷ</button>
        <button type="button" className="primary-button" onClick={() => handleStart(replaceAttemptId !== null)} disabled={sectionIndexes.length === 0}>
          {replaceAttemptId ? 'Làm lại từ đầu' : 'Bắt đầu'}
        </button>
      </div>
    </Dialog>
  )
}

function countQuestions(section) {
  return section.groups.reduce((total, group) => total + group.questions.length, 0)
}

function Dialog({ children, onClose }) {
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      {/* Clicks inside the dialog must not close it */}
      <div className="dialog" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}
