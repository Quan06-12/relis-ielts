import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createTest, importTestFile } from '../../api/testEditor.js'
import { getErrorMessage } from '../../api/errorMessages.js'
import { useAuth } from '../../auth/AuthContext.jsx'

// Icons drawn as one SVG path each (24×24, stroke)
const ICONS = {
  reading: 'M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6M8 11h6',
  listening: 'M3 18v-6a9 9 0 0 1 18 0v6M3 18a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2zm18 0a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2z',
  full: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  single: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5',
  shield: 'M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6zM9 12l2 2 4-4',
  type: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  file: 'M14 3H6v18h12V7zM14 3v4h4M12 17v-6M9 14l3-3 3 3',
}

const FILE_TYPES = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const FILE_MAX_MB = 10

// Step 1 of creating a test: name, skill and kind (US11). Then the editor opens.
// Or "Từ file đề": upload a PDF or Word file, Gemini finds the passages and questions, and the draft opens.
export default function NewTestForm() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  // "+ Tạo đề" → "Đề Listening" opens this form with ?skill=listening
  const [searchParams] = useSearchParams()
  const [skill, setSkill] = useState(searchParams.get('skill') === 'listening' ? 'listening' : 'reading')
  const [kind, setKind] = useState('full')
  const { user } = useAuth()
  // Admins: "Kho đề Relis" (system test, everyone can take it once published) or their own library
  const [place, setPlace] = useState(searchParams.get('system') === '1' ? 'system' : 'mine')
  const [error, setError] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [method, setMethod] = useState('manual') // 'manual' | 'file'
  const [file, setFile] = useState(null)
  const fromFile = method === 'file'

  const sectionWord = skill === 'reading' ? 'passage' : 'part'
  const fullSize = skill === 'reading' ? 3 : 4

  function chooseFile(event) {
    const chosen = event.target.files[0] ?? null
    setError('')
    if (chosen && chosen.size > FILE_MAX_MB * 1024 * 1024) {
      setError(`File quá lớn, tối đa ${FILE_MAX_MB} MB.`)
      setFile(null)
      return
    }
    setFile(chosen)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (fromFile) {
      if (!file) return setError('Hãy chọn file PDF hoặc Word.')
      setIsCreating(true)
      try {
        const { test, summary } = await importTestFile({ file, skill, title })
        navigate(`/tests/${test.id}/edit`, { replace: true, state: { importSummary: summary } })
      } catch (importError) {
        setError(getErrorMessage(importError))
        setIsCreating(false)
      }
      return
    }
    setIsCreating(true)
    try {
      const test = await createTest({ title, skill, kind, system: user?.isAdmin === true && place === 'system' })
      navigate(`/tests/${test.id}/edit`, { replace: true })
    } catch (createError) {
      setError(getErrorMessage(createError))
      setIsCreating(false)
    }
  }

  return (
    <main className="page">
      <form className="new-test-form" onSubmit={handleSubmit}>
        <h1>{user?.isAdmin && place === 'system' && !fromFile ? 'Tạo đề cho Kho đề Relis' : 'Tạo đề mới'}</h1>

        <ChoiceTiles
          legend="Cách tạo"
          value={method}
          onChange={(value) => {
            setMethod(value)
            setError('')
          }}
          options={[
            { value: 'manual', title: 'Nhập tay', text: 'Dán passage và soạn từng câu hỏi', icon: ICONS.type },
            {
              value: 'file',
              title: 'Từ file đề (PDF, Word)',
              text: user?.isGuest ? 'Cần đăng nhập Google để dùng' : 'AI tách passage, câu hỏi và đáp án giúp bạn',
              icon: ICONS.file,
              disabled: user?.isGuest === true,
            },
          ]}
        />

        <label className="editor-field">
          Tên đề {fromFile && <small>(để trống thì lấy tên trong file)</small>}
          <input
            type="text"
            required={!fromFile}
            maxLength={120}
            placeholder="Ví dụ: Cambridge 18 – Test 1"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <ChoiceTiles
          className="half"
          legend="Kỹ năng"
          value={skill}
          onChange={setSkill}
          options={[
            { value: 'reading', title: 'Reading', text: 'Đoạn văn bên trái, câu hỏi bên phải', icon: ICONS.reading, tone: 'reading' },
            { value: 'listening', title: 'Listening', text: 'File audio kèm câu hỏi theo từng part', icon: ICONS.listening, tone: 'listening' },
          ]}
        />

        {fromFile ? (
          <div className="editor-field import-file half">
            File đề
            <label className={file ? 'import-drop chosen' : 'import-drop'}>
              <input type="file" accept={FILE_TYPES} onChange={chooseFile} disabled={isCreating} />
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS.file} />
              </svg>
              {file ? (
                <span>
                  <strong>{file.name}</strong> · {(file.size / 1024 / 1024).toFixed(1)} MB · bấm để đổi file
                </span>
              ) : (
                <span>
                  <strong>Chọn file PDF hoặc Word (.docx)</strong> · tối đa {FILE_MAX_MB} MB, PDF scan cũng được
                </span>
              )}
            </label>
            <p className="import-notes">
              Đề được lưu thành bản nháp để bạn kiểm tra · tối đa 10 file mỗi ngày
              <span className="help-tip">
                <button type="button" aria-label="Cách AI đọc file đề" aria-describedby="import-help">?</button>
                <span role="tooltip" id="import-help">
                  AI tự nhận passage{skill === 'listening' ? ' (transcript)' : ''}, dạng câu hỏi và đáp án nếu file có phần đáp án; AI không tự giải đề, câu không có đáp án sẽ để trống. Ảnh trong file (bản đồ, sơ đồ) và audio bạn tự tải lên sau. File được gửi tới Google Gemini (bản miễn phí); Google có thể dùng nội dung này để cải thiện dịch vụ, nên đừng tải lên tài liệu riêng tư.
                </span>
              </span>
            </p>
          </div>
        ) : (
        <ChoiceTiles
          className="half"
          legend="Loại đề"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'full', title: 'Full test', text: `${fullSize} ${sectionWord}, tính band khi làm đủ`, icon: ICONS.full },
            { value: 'single', title: 'Bài lẻ', text: `1 ${sectionWord}, luyện nhanh một phần`, icon: ICONS.single },
          ]}
        />
        )}

        {user?.isAdmin && !fromFile && (
          <ChoiceTiles
            legend="Lưu vào"
            value={place}
            onChange={setPlace}
            options={[
              { value: 'mine', title: 'Đề của tôi', text: 'Chỉ bạn và lớp bạn chia sẻ thấy', icon: ICONS.single },
              { value: 'system', title: 'Kho đề Relis', text: 'Mọi người làm được khi xuất bản', icon: ICONS.shield, tone: 'system' },
            ]}
          />
        )}

        {error && <p className="editor-error" role="alert">{error}</p>}

        <button type="submit" className="editor-button primary" disabled={isCreating}>
          {fromFile ? (isCreating ? 'AI đang đọc đề… thường mất 20–60 giây' : 'Đọc file và tạo đề') : isCreating ? 'Đang tạo…' : 'Tạo và soạn đề'}
        </button>
      </form>
    </main>
  )
}

// A group of large selectable cards. Each card is a real radio button (hidden), so the keyboard
// and screen readers work as with ordinary radios.
function ChoiceTiles({ legend, value, onChange, options, className = '' }) {
  return (
    <fieldset className={`choice-tiles ${className}`.trim()}>
      <legend>{legend}</legend>
      <div className="choice-tiles-grid">
        {options.map((option) => (
          <label key={option.value} className={`choice-tile ${option.tone ?? ''} ${value === option.value ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}`}>
            <input type="radio" name={legend} checked={value === option.value} disabled={option.disabled} onChange={() => onChange(option.value)} />
            <span className="choice-tile-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={option.icon} />
              </svg>
            </span>
            <span className="choice-tile-text">
              <strong>{option.title}</strong>
              <span>{option.text}</span>
            </span>
            <span className="choice-tile-check" aria-hidden="true">✓</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
