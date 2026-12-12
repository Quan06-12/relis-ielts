// "AI tự điền" for a vocabulary word: the prompt, the JSON schema Gemini must follow,
// and the clean-up of its reply. Pure, unit tested.
import { WORD_TYPES, WORD_LEVELS } from '../models/VocabSet.js'

const LIMITS = { meaning: 200, phonetic: 80, note: 500, verbForms: 120, collocations: 300, example: 500 }

export const WORD_SCHEMA = {
  type: 'OBJECT',
  properties: {
    type: { type: 'STRING', enum: WORD_TYPES },
    phonetic: { type: 'STRING' },
    level: { type: 'STRING', enum: WORD_LEVELS.filter(Boolean) },
    meaning: { type: 'STRING' },
    verbForms: { type: 'STRING' },
    collocations: { type: 'STRING' },
    example: { type: 'STRING' },
    note: { type: 'STRING' },
  },
  required: ['type', 'phonetic', 'level', 'meaning', 'collocations', 'example', 'note'],
}

export function buildWordPrompt(term, context = '') {
  return [
    'You help Vietnamese students preparing for IELTS build a vocabulary notebook.',
    `Word or phrase: "${term}"`,
    context ? `It appears in this sentence: "${context}". Explain the meaning it has in this sentence.` : '',
    '',
    'Answer in the JSON schema given:',
    '- type: n (noun), np (noun phrase), v (verb), phrv (phrasal verb), adj (adjective), adjp (adjective phrase), adv (adverb), advp (adverb phrase), phr (idiom or other fixed phrase), other.',
    '- phonetic: British IPA between slashes, for example /səˈsteɪnəbl/.',
    '- level: the CEFR level of this word or phrase (A1, A2, B1, B2, C1 or C2).',
    '- meaning: a short Vietnamese meaning, at most 12 words.',
    '- verbForms: only for v and phrv, the base, past and past participle, for example "give up – gave up – given up"; otherwise "".',
    '- collocations: two or three common collocations in English, separated by commas.',
    '- example: one natural English sentence of IELTS level using the word, different from the sentence above.',
    '- note: one short note in Vietnamese: a synonym, a word family or a common mistake.',
  ]
    .filter((line) => line !== '')
    .join('\n')
}

const text = (value) => (typeof value === 'string' ? value.trim() : '')

// Gemini's reply → fields for the word form. Unknown types or levels become 'other' / ''.
export function cleanWordReply(reply) {
  const type = WORD_TYPES.includes(reply?.type) ? reply.type : 'other'
  const level = text(reply?.level).toUpperCase()
  let phonetic = text(reply?.phonetic)
  if (phonetic && !phonetic.startsWith('/')) phonetic = `/${phonetic.replace(/^\[|\]$/g, '')}/`

  const fields = {
    type,
    level: WORD_LEVELS.includes(level) ? level : '',
    phonetic,
    meaning: text(reply?.meaning),
    verbForms: type === 'v' || type === 'phrv' ? text(reply?.verbForms) : '',
    collocations: text(reply?.collocations),
    example: text(reply?.example),
    note: text(reply?.note),
  }
  for (const [field, max] of Object.entries(LIMITS)) fields[field] = fields[field].slice(0, max)
  return fields
}
