// Turning a test file (PDF or Word) into a Relis test with the help of Gemini.
// This file only holds the pure parts, unit tested: the prompt, the JSON schema Gemini must follow,
// and the clean-up that turns Gemini's reply into sections the editor can open as a draft.

const QUESTION_TYPES = ['tfng', 'ynng', 'mcq', 'multi_select', 'matching', 'completion', 'short_answer']
const FIXED_OPTIONS = { tfng: ['TRUE', 'FALSE', 'NOT GIVEN'], ynng: ['YES', 'NO', 'NOT GIVEN'] }
const TEXT_TYPES = ['completion', 'short_answer']
const MAX_SECTIONS = 6
const TITLE_MAX = 120

// Default time when the file does not say (same as a new test: newTestLayout)
const MINUTES = { reading: { full: 60, perSection: 20 }, listening: { full: 40, perSection: 10 } }
const FULL_SECTIONS = { reading: 3, listening: 4 }

// The shape Gemini must answer with (Gemini "responseSchema", OpenAPI subset)
export const IMPORT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    sections: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          text: { type: 'STRING' },
          groups: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                type: { type: 'STRING', enum: QUESTION_TYPES },
                instruction: { type: 'STRING' },
                options: { type: 'ARRAY', items: { type: 'STRING' } },
                questions: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      number: { type: 'INTEGER' },
                      prompt: { type: 'STRING' },
                      options: { type: 'ARRAY', items: { type: 'STRING' } },
                      answers: { type: 'ARRAY', items: { type: 'STRING' } },
                      evidence: { type: 'STRING' },
                      explanation: { type: 'STRING' },
                    },
                    required: ['prompt', 'answers'],
                  },
                },
              },
              required: ['type', 'instruction', 'questions'],
            },
          },
        },
        required: ['title', 'text', 'groups'],
      },
    },
  },
  required: ['title', 'sections'],
}

// What Gemini is asked to do. The file itself is sent next to this text.
export function buildImportPrompt(skill) {
  const isReading = skill === 'reading'
  const section = isReading ? 'passage' : 'part'
  return [
    `The attached document is an IELTS ${isReading ? 'Reading' : 'Listening'} test. Copy it into the JSON schema given.`,
    'Copy the wording exactly as written. Never invent, summarise or translate passages, questions or answers.',
    '',
    `sections: one item per ${section}, in order. title: its heading (for example "${isReading ? 'Passage 1' : 'Part 1'}" or the ${section} title).`,
    isReading
      ? 'text: the full passage. One paragraph per line, separated by "\\n". Leave out paragraph letters such as "A" at the start of a paragraph and leave out page numbers, headers and footers.'
      : 'text: the transcript (tapescript) of this part if the document contains one, otherwise "". One speaker turn per line, for example "MAN: words".',
    '',
    'groups: each set of questions that shares one instruction ("Questions 1-5 ..."). instruction: that instruction, word for word. type:',
    '- tfng: TRUE / FALSE / NOT GIVEN. ynng: YES / NO / NOT GIVEN.',
    '- mcq: choose ONE letter. Put the choices in options as "A. text", "B. text" ...',
    '- multi_select: choose TWO (or more) letters from one list. Make ONE question for the whole set, with every correct letter in answers.',
    '- matching: headings, information, features, sentence endings, matching names. Put the full list in the group options, as "i. heading" or "A. name", and one question per item to match.',
    '- completion: sentence, summary, note, table, flow-chart, form or diagram completion. Write the prompt with "____" where the gap is.',
    '- short_answer: questions answered in a few words.',
    '',
    'questions: number = the question number in the document. prompt = the question or the statement.',
    'answers: ONLY from an answer key in the document. Choice questions: the letter or the full option. Gap questions: every accepted answer as its own item ("10" and "ten"). If the document has no answer key, answers = []. Never answer the questions yourself.',
    `evidence: when an answer is given, the shortest sentence or phrase of the ${isReading ? 'passage' : 'transcript'} that proves it, copied character for character. Otherwise "".`,
    'explanation: only if the document explains the answer, otherwise "".',
    'title: the title of the test if the document shows one, otherwise "".',
  ].join('\n')
}

// ---- cleaning Gemini's reply ----

const text = (value) => (typeof value === 'string' ? value : '').trim()
const list = (value) => (Array.isArray(value) ? value.map(text).filter((item) => item !== '') : [])

// "A" at the start of most paragraphs of a passage is a paragraph letter; Relis adds its own
function dropParagraphLetters(passage) {
  const lines = passage.split('\n')
  const filled = lines.filter((line) => line.trim() !== '')
  const lettered = filled.filter((line) => /^[A-Z]\s+(?=\S)/.test(line.trim()))
  if (filled.length < 2 || lettered.length < filled.length / 2) return passage
  return lines.map((line) => line.replace(/^\s*[A-Z]\s+(?=\S)/, '')).join('\n')
}

// Normalises spaces and typographic quotes, and remembers where each kept character came from,
// so a quote found in the normalised text can be mapped back to the original positions.
function normalise(value) {
  let out = ''
  const from = []
  let lastWasSpace = false
  for (let index = 0; index < value.length; index += 1) {
    let char = value[index]
    if (/\s/.test(char)) {
      if (lastWasSpace) continue
      char = ' '
      lastWasSpace = true
    } else {
      lastWasSpace = false
      char = char.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').toLowerCase()
    }
    out += char
    from.push(index)
  }
  return { out, from }
}

// Where a quote sits in the passage or transcript, as evidence { start, end }, or null.
// Tolerates differences in spaces, line breaks, letter case and typographic quotes.
export function locateQuote(source, quote) {
  const wanted = text(quote)
  if (!source || wanted === '') return null
  const exact = source.indexOf(wanted)
  if (exact !== -1) return { start: exact, end: exact + wanted.length }

  const haystack = normalise(source)
  const needle = normalise(wanted).out.trim()
  if (needle.length < 3) return null
  const found = haystack.out.indexOf(needle)
  if (found === -1) return null
  return { start: haystack.from[found], end: haystack.from[found + needle.length - 1] + 1 }
}

// The option an answer refers to: "B", "b", "B." or the full "B. text" all give "B. text"
function matchOption(answer, options) {
  const wanted = answer.toLowerCase()
  const exact = options.find((option) => option.toLowerCase() === wanted)
  if (exact) return exact
  const label = wanted.replace(/[.)\s]+$/, '')
  const byLabel = options.find((option) => {
    const optionLabel = option.toLowerCase().match(/^([a-z]+|[ivx]+)[.)\s]/)?.[1]
    return optionLabel !== undefined && optionLabel === label
  })
  if (byLabel) return byLabel
  // The answer is the option's text without its letter: "picnic tables" for "B. picnic tables"
  return options.find((option) => option.toLowerCase().replace(/^([a-z]+|[ivx]+)[.)]\s*/, '') === wanted)
}

// A fixed-option answer: "True", "T", "not given" → "TRUE", "TRUE", "NOT GIVEN"
function matchFixed(answer, options) {
  const wanted = answer.toUpperCase().replace(/\s+/g, ' ').trim()
  return options.find((option) => option === wanted || option[0] === wanted)
}

function cleanQuestion(raw, type, groupOptions, sourceText, notes) {
  let options = []
  let answers = []
  const given = list(raw?.answers)

  if (FIXED_OPTIONS[type]) {
    options = [...FIXED_OPTIONS[type]]
    answers = given.map((answer) => matchFixed(answer, options)).filter(Boolean)
  } else if (TEXT_TYPES.includes(type)) {
    // "10 / ten" or "10 OR ten" are two accepted answers
    answers = given.flatMap((answer) => answer.split(/\s+\/\s+|\s+OR\s+/)).map((answer) => answer.trim()).filter(Boolean)
  } else {
    options = list(raw?.options)
    if (options.length === 0) options = [...groupOptions]
    answers = [...new Set(given.map((answer) => matchOption(answer, options)).filter(Boolean))]
    if (type !== 'multi_select') answers = answers.slice(0, 1)
  }

  let prompt = text(raw?.prompt)
  if (type === 'completion' && !/_{2,}/.test(prompt)) prompt = prompt === '' ? '____' : `${prompt} ____`

  let evidence = null
  if (answers.length > 0) {
    evidence = locateQuote(sourceText, raw?.evidence)
    if (!evidence) notes.withoutEvidence += 1
  } else {
    notes.withoutAnswer += 1
  }

  const explanation = text(raw?.explanation)
  return {
    prompt,
    options,
    answers,
    explanation: explanation === '' ? [] : explanation.split('\n').map((line) => line.trim()).filter(Boolean),
    evidence,
  }
}

// Gemini's reply → { title, kind, durationMin, sections, summary } ready for Test.create.
// summary counts what the teacher still has to check: questions without an answer or without evidence.
export function toImportedTest(reply, { skill, title: chosenTitle = '', fileName = '' }) {
  const notes = { withoutAnswer: 0, withoutEvidence: 0 }
  const isReading = skill === 'reading'

  const sections = (Array.isArray(reply?.sections) ? reply.sections : []).slice(0, MAX_SECTIONS).map((rawSection, index) => {
    const body = isReading ? dropParagraphLetters(text(rawSection?.text)) : text(rawSection?.text)
    const groups = (Array.isArray(rawSection?.groups) ? rawSection.groups : [])
      .map((rawGroup) => {
        const type = QUESTION_TYPES.includes(rawGroup?.type) ? rawGroup.type : 'short_answer'
        const groupOptions = list(rawGroup?.options)
        const questions = (Array.isArray(rawGroup?.questions) ? rawGroup.questions : [])
          .filter((rawQuestion) => text(rawQuestion?.prompt) !== '' || list(rawQuestion?.answers).length > 0)
          .map((rawQuestion) => cleanQuestion(rawQuestion, type, groupOptions, body, notes))
        return { type, instruction: text(rawGroup?.instruction), questions }
      })
      .filter((group) => group.questions.length > 0)

    return {
      title: text(rawSection?.title) || `${isReading ? 'Passage' : 'Part'} ${index + 1}`,
      ...(isReading ? { passage: body } : { transcript: body }),
      groups,
    }
  })

  const questionCount = sections.reduce((sum, section) => sum + section.groups.reduce((count, group) => count + group.questions.length, 0), 0)
  const kind = sections.length === FULL_SECTIONS[skill] ? 'full' : 'single'
  const minutes = MINUTES[skill]
  const durationMin = kind === 'full' ? minutes.full : Math.min(180, Math.max(1, sections.length) * minutes.perSection)
  const fromFile = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  const title = (text(chosenTitle) || text(reply?.title) || fromFile || 'Đề nhập từ file').slice(0, TITLE_MAX)

  return { title, kind, durationMin, sections, summary: { questionCount, sectionCount: sections.length, ...notes } }
}
