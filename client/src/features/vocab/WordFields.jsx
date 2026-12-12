import { useState } from 'react'
import { suggestWord } from '../../api/vocab.js'
import '../../pages/VocabPage.css'
import { getErrorMessage } from '../../api/errorMessages.js'
import { WORD_TYPES, LEVELS, typeClass, typeInfo, levelClass, hasVerbForms, withSuggestion } from './vocabDisplay.js'

// The fields of a word, shared by "Thêm vào từ vựng" (review page) and the word panel of a set.
// "AI tự điền" asks Gemini for the type, phonetic, CEFR level, meaning, verb forms, collocations,
// an example and a note; the student can still change everything before saving.
// context = the sentence the word comes from, so the AI explains the meaning it has there.
export default function WordFields({ form, onChange, context = '', autoFocusMeaning = false }) {
  const [isAsking, setIsAsking] = useState(false)
  const [aiError, setAiError] = useState('')
  const change = (field) => (event) => onChange({ ...form, [field]: event.target.value })

  async function askAi() {
    setAiError('')
    setIsAsking(true)
    try {
      onChange(withSuggestion(form, await suggestWord(form.term.trim(), context)))
    } catch (error) {
      setAiError(getErrorMessage(error))
    } finally {
      setIsAsking(false)
    }
  }

  return (
    <div className="word-fields">
      <div className="word-fields-term">
        <label>
          Từ vựng *
          <input type="text" required maxLength={80} value={form.term} onChange={change('term')} />
        </label>
        <button type="button" className="ai-fill" onClick={askAi} disabled={isAsking || form.term.trim() === ''}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" />
          </svg>
          {isAsking ? 'AI đang điền…' : 'AI tự điền'}
        </button>
      </div>
      {aiError && <p className="form-error" role="alert">{aiError}</p>}

      <div className="word-fields-row">
        <label>
          <span className="field-label">
            Loại từ <span className={typeClass(form.type)}>{typeInfo(form.type).short}</span>
          </span>
          <select value={form.type} onChange={change('type')}>
            {WORD_TYPES.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">
            Trình độ {form.level && <span className={levelClass(form.level)}>{form.level}</span>}
          </span>
          <select value={form.level} onChange={change('level')}>
            <option value="">Chưa rõ</option>
            {LEVELS.map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">Phiên âm</span>
          <input type="text" maxLength={80} value={form.phonetic} onChange={change('phonetic')} placeholder="/səˈsteɪnəbl/" />
        </label>
      </div>

      <label>
        Nghĩa *
        <input type="text" required maxLength={200} autoFocus={autoFocusMeaning} value={form.meaning} onChange={change('meaning')} placeholder="Ví dụ: bền vững" />
      </label>
      {hasVerbForms(form.type) && (
        <label>
          Công thức động từ
          <input type="text" maxLength={120} value={form.verbForms} onChange={change('verbForms')} placeholder="Ví dụ: give up – gave up – given up" />
        </label>
      )}
      <label>
        Collocation
        <input type="text" maxLength={300} value={form.collocations} onChange={change('collocations')} placeholder="Ví dụ: sustainable development, sustainable growth" />
      </label>
      <label>
        Câu ví dụ
        <textarea rows={2} maxLength={500} value={form.example} onChange={change('example')} />
      </label>
      <label>
        Ghi chú
        <textarea rows={2} maxLength={500} value={form.note} onChange={change('note')} placeholder="Từ đồng nghĩa, họ từ, lỗi hay gặp…" />
      </label>
    </div>
  )
}
