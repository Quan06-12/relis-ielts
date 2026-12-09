import mongoose from 'mongoose'

// A test is stored as one document with everything nested inside:
// test → sections (passages / parts) → groups of questions → questions.
// It is always opened whole and has at most 40 questions, so nesting is simpler than separate collections.

// No _id: a range is a value, not a document
const evidenceSchema = new mongoose.Schema({ start: Number, end: Number }, { _id: false })

// Pictures come from our upload endpoint (Cloudinary), so only https links are accepted
const imageUrl = {
  type: String,
  default: null,
  validate: { validator: (value) => value === null || /^https:\/\/\S+$/.test(value), message: 'image must be an https URL' },
}

// A picture inside a Reading passage, placed between paragraphs:
// afterParagraph 0 = before the first paragraph, 1 = after paragraph A, 2 = after B …
// Pictures are kept outside the passage text, so evidence { start, end } positions never move.
const passageImageSchema = new mongoose.Schema(
  { url: { ...imageUrl, default: undefined, required: true }, afterParagraph: { type: Number, min: 0, default: 0 } },
  { _id: false }
)

const questionSchema = new mongoose.Schema({
  number: { type: Number },                       // 1..n across the whole test, set by the server
  prompt: { type: String, default: '' },
  options: { type: [String], default: [] },       // choices for multiple choice, T/F/NG, matching
  answers: { type: [String], default: [] },       // every accepted answer, e.g. ["10", "ten"]
  explanation: { type: [String], default: [] },   // step-by-step explanation for the review page
  evidence: { type: evidenceSchema, default: null }, // character range in the passage or transcript (US18)
  imageUrl,                                       // optional picture shown with the question
})

const groupSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['mcq', 'multi_select', 'tfng', 'ynng', 'matching', 'completion', 'short_answer'],
    required: true,
  },
  instruction: { type: String, default: '' },
  imageUrl,                                       // optional picture for the whole group, e.g. a map or diagram to label
  questions: { type: [questionSchema], default: [] },
})

const sectionSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  passage: { type: String, default: '' },          // Reading
  images: { type: [passageImageSchema], default: [] }, // Reading: pictures between paragraphs
  audioUrl: { type: String, default: null },       // Listening
  audioDurationSec: { type: Number, default: null },
  transcript: { type: String, default: '' },       // Listening, shown only on the review page
  groups: { type: [groupSchema], default: [] },
})

const testSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    skill: { type: String, enum: ['reading', 'listening'], required: true },
    kind: { type: String, enum: ['full', 'single'], required: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    coverUrl: { type: String, default: null },
    durationMin: { type: Number, min: 1, max: 180, required: true },
    sections: { type: [sectionSchema], default: [] },
    questionCount: { type: Number, default: 0 },
    // A deleted test that someone already took is hidden instead of removed,
    // so history and gradebooks still work
    hidden: { type: Boolean, default: false },
    // System tests come with Relis: every signed-in user can take them, nobody edits them in the app
    // (they are loaded by `npm run seed:system`)
    isSystem: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
)

export const Test = mongoose.model('Test', testSchema)
