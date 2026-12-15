import { archive } from './evidence.js'
import { buildAnswer } from './answerBuilder.js'
import { keywords, normalize } from './retrieval.js'

// Search-only descriptions disambiguate short titles and domain terminology.
// Only the corresponding public record can be shown to a visitor.
const descriptions = {
  project_catalogue: ['Examples of software he has made, built and created so far. His project portfolio.', 'A collection of his past creations and personal work.'],
  'experience-ias-erp-consultancy': 'Enterprise resource planning (ERP) software consultancy.',
  'project-xampp-mysql-marketplace': 'A vehicle listings database assignment with a MongoDB customer service ticket workflow.',
  internship_history: 'Companies and employers where he gained professional work experience as an intern.',
  'project-solevault': [
    'Online shopping marketplace for buying and selling shoes, sneakers and trainers.',
    'A web app built for the footwear market.',
  ],
  'project-pump-it-up': ['Predicting which water pumps in Africa are working or need repairs.', 'Machine learning on water infrastructure failures in Tanzania.'],
  'project-icf-control-center': 'Managing compute jobs and checking the university GPU queue.',
  'project-label-and-co': 'A multiplayer business game for learning supply chain management.',
  'project-carbonopt-ai': ['Reducing industrial pollution while keeping a factory profitable.', 'Optimizing trade-offs between carbon emissions, costs and profits.'],
}
const education = {
  answer: archive.filter(record => record.tool === 'get_education').map(record => record.answer).join(' '),
  links: [{ label: 'Education', url: '/about' }],
}

const passages = archive.flatMap(record => {
  const [summary, ...highlights] = record.answer.split(/\n• /)
  const texts = [summary.trim(), ...highlights, descriptions[record.id]]
  return texts.flat().filter(Boolean).map(text => ({ record, text }))
})
passages.push({ record: education, text: 'His academic background, university education, qualifications and degrees.' })
export const passageTexts = passages.map(({ text }) => text)

const vocabulary = new Set(normalize(passageTexts.join(' ') +
  ' projects internships graduate graduation university degree employers education skills contact experience').split(' '))

function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i)
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1)
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

export function correctTypos(question) {
  return normalize(question).split(' ').map(word => {
    if (word.length < 5 || vocabulary.has(word)) return word
    const matches = [...vocabulary].filter(candidate => candidate.length >= 5 && oneEdit(word, candidate))
    return matches.length === 1 ? matches[0] : word
  }).join(' ')
}

// Use corpus frequency to give distinctive terms more weight than generic ones.
const documents = passageTexts.map(keywords)
const frequency = new Map()
for (const words of documents) {
  for (const word of words) frequency.set(word, (frequency.get(word) ?? 0) + 1)
}

function rankPassages(question, scores) {
  const query = [...keywords(question)]
  const weighted = query.map(word => ({
    word, weight: Math.log((documents.length + 1) / (frequency.get(word) ?? 1)),
  }))
  const total = weighted.reduce((sum, term) => sum + term.weight, 0)
  return passages.map(({ record }, i) => {
    let overlap = 0
    for (const { word, weight } of weighted) {
      if (documents[i].has(word)) overlap += weight
    }
    // Keep cosine similarity as the main signal and cap the lexical contribution.
    const lexical = overlap / Math.max(4, total)
    return { record, score: scores[i] + 0.14 * lexical, similarity: scores[i] }
  }).sort((a, b) => b.score - a.score)
}

export async function semanticAnswer(question, previousTopic, fallback, search) {
  if (fallback.grounded || (fallback.blocked && !fallback.checkSpelling)) return null
  const corrected = correctTypos(question)
  if (corrected !== normalize(question)) {
    const answer = buildAnswer(corrected, previousTopic)
    if (answer.blocked || answer.grounded) return answer
  }
  if (fallback.blocked) return null
  // Remove conversational framing that otherwise favors the general project list.
  const query = corrected.replace(/^(?:did|does|has) (?:he|cem) (?:build|built|make|made|create|created|develop|developed) (?:anything|something) for (.+)$/, 'software for $1')
  const scores = await search(query)
  if (scores.length !== passages.length || !scores.every(Number.isFinite)) return null
  const ranked = rankPassages(corrected, scores)
  const best = ranked[0]
  const runnerUp = ranked.find(({ record }) => record !== best.record)
  // Require both absolute relevance and separation from the next distinct record.
  if (best.similarity < 0.31 || best.score < 0.43 || best.score - runnerUp.score < 0.04) return null
  // Similar forecasting language alone does not establish what a model predicts.
  const target = corrected.match(/\b(?:predicting|forecasting|predicts|forecasts) (.+)$/)?.[1]
  if (target) {
    const terms = normalize(best.record.answer).split(' ')
    const subjects = target.split(' ').filter(word => word.length > 3 && !['whether', 'which', 'that', 'from', 'with', 'their'].includes(word))
    if (subjects.length && !subjects.some(word => terms.includes(word))) return null
  }
  const { answer, links, topic } = best.record
  return { answer, links, topic, usedModel: true }
}
