import FileUploadButton from './FileUploadButton.jsx'
import TestImage from '../../components/TestImage.jsx'

// Add, change or remove one picture (for a group or a question) in the editor.
export default function ImageField({ label, hint, url, onChange }) {
  return (
    <div className="editor-field image-field">
      {label} {hint && <small>{hint}</small>}
      {url && <TestImage url={url} className="editor-image" />}
      <div className="image-field-actions">
        <FileUploadButton
          kind="image"
          accept="image/jpeg,image/png,image/webp"
          label={url ? 'Đổi ảnh' : '+ Thêm ảnh (jpg, png, webp, tối đa 5 MB)'}
          onUploaded={({ url: uploaded }) => onChange(uploaded)}
        />
        {url && (
          <button type="button" className="link-button danger" onClick={() => onChange(null)}>
            Bỏ ảnh
          </button>
        )}
      </div>
    </div>
  )
}
