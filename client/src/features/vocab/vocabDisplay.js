// Small pure helpers for the vocabulary pages (US47, US48), unit tested.

// Word types come in pairs that share a colour: the word in the strong shade, its phrase in the
// light shade (verb dark green, phrasal verb light green; noun dark blue, noun phrase light blue …).
// family picks the colour, isPhrase the shade (see .word-type in VocabPage.css).
export const WORD_TYPES = [
  { value: 'n', short: 'n', label: 'Danh từ', family: 'noun', isPhrase: false },
  { value: 'np', short: 'n. phr', label: 'Cụm danh từ', family: 'noun', isPhrase: true },
  { value: 'v', short: 'v', label: 'Động từ', family: 'verb', isPhrase: false },
  { value: 'phrv', short: 'phr. v', label: 'Cụm động từ', family: 'verb', isPhrase: true },
  { value: 'adj', short: 'adj', label: 'Tính từ', family: 'adj', isPhrase: false },
  { value: 'adjp', short: 'adj. phr', label: 'Cụm tính từ', family: 'adj', isPhrase: true },
  { value: 'adv', short: 'adv', label: 'Trạng từ', family: 'adv', isPhrase: false },
  { value: 'advp', short: 'adv. phr', label: 'Cụm trạng từ', family: 'adv', isPhrase: true },
  { value: 'phr', short: 'idiom', label: 'Thành ngữ, cụm cố định', family: 'idiom', isPhrase: true },
  { value: 'other', short: '…', label: 'Khác', family: 'other', isPhrase: false },
]

export function typeInfo(value) {
  return WORD_TYPES.find((type) => type.value === value) ?? WORD_TYPES.at(-1)
}

// Class names for the coloured type badge: "word-type verb phrase"
export function typeClass(value) {
  const info = typeInfo(value)
  return `word-type ${info.family} ${info.isPhrase ? 'phrase' : 'word'}`
}

// Verbs and phrasal verbs keep their forms ("give up – gave up – given up")
export function hasVerbForms(type) {
  return type === 'v' || type === 'phrv'
}

// CEFR levels; each band (A, B, C) has its own colour
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

export function levelClass(level) {
  return LEVELS.includes(level) ? `level-badge band-${level[0].toLowerCase()}` : ''
}

// The AI suggestion merged into the form: it fills every field except the term,
// and the example from the passage is kept when there is one
export function withSuggestion(form, suggestion) {
  const merged = { ...form }
  for (const field of ['type', 'level', 'phonetic', 'meaning', 'verbForms', 'collocations', 'note']) {
    if (suggestion[field] !== undefined) merged[field] = suggestion[field]
  }
  if ((form.example ?? '').trim() === '' && suggestion.example) merged.example = suggestion.example
  return merged
}

// "0 từ", "5 từ": the same wording as the vocabulary set page
export function wordCountLabel(count) {
  return `${count} từ`
}

// "sustainable · mitigate · biodiversity", or a hint when the set is empty
export function previewLabel(preview) {
  return preview.length ? preview.join(' · ') : 'Chưa có từ nào'
}

// Words whose term, meaning or note contains the search text (ignoring case and Vietnamese accents)
export function filterWords(words, query) {
  const plain = (value) => (value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  const needle = plain(query).trim()
  if (needle === '') return words
  return words.filter((word) => [word.term, word.meaning, word.note].some((field) => plain(field).includes(needle)))
}

// An empty form, or the fields of the word being edited
export function wordForm(word = null) {
  return {
    type: word?.type ?? 'n',
    term: word?.term ?? '',
    meaning: word?.meaning ?? '',
    phonetic: word?.phonetic ?? '',
    level: word?.level ?? '',
    note: word?.note ?? '',
    verbForms: word?.verbForms ?? '',
    collocations: word?.collocations ?? '',
    example: word?.example ?? '',
  }
}
