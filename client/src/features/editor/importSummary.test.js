import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importSummaryText } from './importSummary.js'

test('importSummaryText names what is left to check', () => {
  assert.equal(
    importSummaryText({ questionCount: 13, withoutAnswer: 0, withoutEvidence: 0 }),
    'AI đã tạo 13 câu hỏi từ file. Hãy kiểm tra từng câu trước khi xuất bản.',
  )
  const text = importSummaryText({ questionCount: 40, withoutAnswer: 40, withoutEvidence: 2 })
  assert.match(text, /40 câu chưa có đáp án/)
  assert.match(text, /2 câu chưa tìm được bằng chứng/)
})
