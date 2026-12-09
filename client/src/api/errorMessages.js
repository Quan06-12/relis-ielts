// Vietnamese text for each error code in docs/api/README.md.
// The UI shows these instead of the server's English `message`.
const messages = {
  VALIDATION_ERROR: 'Thông tin chưa hợp lệ, vui lòng kiểm tra lại.',
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
  INVALID_GOOGLE_TOKEN: 'Google không xác nhận được tài khoản, vui lòng thử lại.',
  ADMIN_ONLY: 'Chỉ quản trị viên mới làm được việc này.',
  GUEST_NOT_ALLOWED: 'Tài khoản khách không dùng được tính năng này (lớp học, nhập đề từ file). Hãy đăng nhập bằng Google.',
  TOO_MANY_GUESTS: 'Đã tạo quá nhiều tài khoản khách từ mạng này. Vui lòng thử lại sau.',
  ATTEMPT_IN_CLASS: 'Bài làm cho lớp không xoá được, vì giáo viên cần nó trong bảng điểm.',
  NOT_FOUND: 'Không tìm thấy nội dung này.',
  ALREADY_MEMBER: 'Bạn đã ở trong lớp này rồi.',
  DUPLICATE_WORD: 'Từ này đã có trong bộ.',
  TEACHER_CANNOT_LEAVE: 'Giáo viên không rời được lớp của mình.',
  DEADLINE_PASSED: 'Bài tập này đã hết hạn nộp.',
  NO_QUESTIONS: 'Đề này chưa có câu hỏi nào để làm.',
  FILE_TOO_LARGE: 'File quá lớn.',
  ATTEMPT_NOT_SUBMITTED: 'Bài này chưa nộp nên chưa xem lại được.',
  INTERNAL_ERROR: 'Máy chủ gặp lỗi, vui lòng thử lại sau.',
  AI_FEEDBACK_FAILED: 'Chưa lấy được nhận xét AI, thử lại sau ít phút.',
  AI_IMPORT_FAILED: 'AI chưa đọc được file đề (có thể đã hết lượt miễn phí). Thử lại sau ít phút, hoặc nhập tay.',
  IMPORT_EMPTY: 'Không tìm thấy câu hỏi nào trong file. Kiểm tra lại file, hoặc nhập tay.',
  TOO_MANY_IMPORTS: 'Hôm nay bạn đã nhập đủ 10 file. Hãy thử lại vào ngày mai, hoặc nhập tay.',
  DATABASE_UNAVAILABLE: 'Máy chủ đang bận, vui lòng thử lại sau.',
}

const NETWORK_ERROR = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'
const UNKNOWN_ERROR = 'Đã có lỗi xảy ra, vui lòng thử lại.'

export function getErrorMessage(error) {
  // No response at all: the server is down, asleep (Render free plan) or the network is off
  if (!error.response) return NETWORK_ERROR

  const code = error.response.data?.error?.code
  return messages[code] ?? UNKNOWN_ERROR
}
