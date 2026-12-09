import './TestImage.css'

// A picture in a test: a figure in a passage, a map or diagram for a group, or a picture for one question.
// Clicking opens it full size in a new tab, which helps with detailed maps.
export default function TestImage({ url, alt = 'Hình minh hoạ', className = '' }) {
  if (!url) return null
  return (
    <figure className={`test-image ${className}`.trim()}>
      <a href={url} target="_blank" rel="noreferrer" title="Mở ảnh cỡ lớn">
        <img src={url} alt={alt} loading="lazy" />
      </a>
    </figure>
  )
}
