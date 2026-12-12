import mongoose from 'mongoose'

// Same 5 colours as classes, used when the set has no cover image (US47)
export const VOCAB_COLORS = ['purple', 'blue', 'green', 'orange', 'pink']
// Word types come in pairs, a word and its phrase: noun / noun phrase, verb / phrasal verb,
// adjective / adjective phrase, adverb / adverb phrase; then idioms and other phrases, and "other".
export const WORD_TYPES = ['n', 'np', 'v', 'phrv', 'adj', 'adjp', 'adv', 'advp', 'phr', 'other']
// CEFR level; '' = not set
export const WORD_LEVELS = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']

// One word of a set (US48). verbForms is only kept for verbs and phrasal verbs ("go – went – gone").
const wordSchema = new mongoose.Schema(
  {
    type: { type: String, enum: WORD_TYPES, default: 'other' },
    term: { type: String, required: true, trim: true, maxlength: 80 },
    meaning: { type: String, required: true, trim: true, maxlength: 200 },
    phonetic: { type: String, default: '', trim: true, maxlength: 80 }, // IPA, e.g. /səˈsteɪnəbl/
    level: { type: String, enum: WORD_LEVELS, default: '' },
    note: { type: String, default: '', trim: true, maxlength: 500 },
    verbForms: { type: String, default: '', trim: true, maxlength: 120 },
    collocations: { type: String, default: '', trim: true, maxlength: 300 },
    example: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true },
)

// A personal vocabulary set by topic (collection "vocabsets"). The words live inside the set:
// a set holds at most a few hundred words and is always read together with them.
const vocabSetSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    color: { type: String, enum: VOCAB_COLORS, default: 'purple' },
    coverUrl: { type: String, default: null },
    words: { type: [wordSchema], default: [] },
  },
  { timestamps: true },
)

export const VocabSet = mongoose.model('VocabSet', vocabSetSchema)
