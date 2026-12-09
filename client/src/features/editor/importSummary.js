// The note shown in the editor right after a test was imported from a file. Pure, unit tested.
// "AI đã tạo 13 câu trong 1 passage. 2 câu chưa có đáp án … Kiểm tra lại trước khi xuất bản."
export function importSummaryText(summary) {
  const parts = [`AI đã tạo ${summary.questionCount} câu hỏi từ file.`]
  if (summary.withoutAnswer > 0) parts.push(`${summary.withoutAnswer} câu chưa có đáp án (file không có phần đáp án), bạn điền giúp.`)
  if (summary.withoutEvidence > 0) parts.push(`${summary.withoutEvidence} câu chưa tìm được bằng chứng trong bài, bạn gắn lại nếu cần.`)
  parts.push('Hãy kiểm tra từng câu trước khi xuất bản.')
  return parts.join(' ')
}
