import { experiences, projects } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'
import skills from './skills.json'
import coursework from './coursework.json'
import activities from './extracurriculars.json'
import { callPortfolioTool, portfolioTools } from './tools.js'
import { findNamedPortfolioEntries, normalize } from './retrieval.js'
import { STOP_WORDS } from './knowledge.js'
import { buildAnswer, buildLowConfidenceAnswer } from './answerBuilder.js'

const collections = { projects, experiences }

export const agentTools = Object.fromEntries([
  ...portfolioTools.map(({ function: { name, description } }) => [
    name, name === 'get_contact' ? description + ' Also read Cem’s public city and country.' : description,
  ]),
  ['get_background', 'Read spoken languages, technical skills, coursework, and volunteering.'],
])

function evidence(id, answer, label, url, topic) {
  return { id, answer, links: url ? [{ label, url }] : [], topic }
}

function collectEvidence(tool) {
  if (!Object.hasOwn(agentTools, tool)) return []
  const data = callPortfolioTool(tool, {}, collections)
  switch (tool) {
    case 'get_education': {
      const { masters, undergraduate } = data
      return [
        evidence('current_degree', `Cem is studying for an ${masters.degree} at the ${masters.university} (${masters.started} to ${masters.expected}, expected).`, 'Education', '/about'),
        evidence('completed_degree', `Cem completed a ${undergraduate.degree} at ${undergraduate.university} in ${undergraduate.completed}. He minored in ${undergraduate.minor}, earned a ${undergraduate.gpa} GPA, and received a ${undergraduate.scholarship}.`, 'Education', '/about'),
      ]
    }
    case 'get_contact':
      return [
        evidence('public_location', `Cem is based in ${data.location}.`, 'About', '/about'),
        evidence('contact_links', 'Use the public contact form or visit Cem’s GitHub or LinkedIn.', 'Contact', data.contact),
        evidence('cv_download', 'Download Cem’s public CV or résumé.', 'CV', data.cv),
      ]
    case 'get_background':
      return [
        ...activities.map(({ id, name, summary, highlights }) => evidence(id, `${name}. ${summary} ${highlights.join(' ')}`, name, id === 'cip101' ? '/projects#cip101-volunteer-project' : undefined)),
        evidence('languages', `Cem speaks ${skills.languages.map(({ name, level, extra }) => `${name} (${level}${extra ? `, ${extra}` : ''})`).join(', ')}.`, 'About', '/about'),
        evidence('technical_skills', `Technical skills include ${[...skills.programmingAndData, ...skills.dataScienceAndML, ...skills.systemsAndDevelopment].join(', ')}.`, 'About', '/about'),
        evidence('coursework', `Relevant coursework includes ${coursework.join(', ')}.`, 'About', '/about'),
      ]
    case 'get_projects':
    case 'get_experience': {
      const isProject = tool === 'get_projects'
      const prefix = isProject ? 'project-' : 'experience-'
      const path = isProject ? '/projects' : '/experience'
      const overview = isProject
        ? `There are ${data.length} projects listed on Cem’s portfolio. They include ${data.map(({ title }) => title).join(', ')}.`
        : `Cem interned at ${data.map(({ company }) => company).join(', ')}. His most recent listed role was ${data[0].title} at ${data[0].company}.`
      return [
        ...data.map((item) => {
          const title = isProject ? item.title : `${item.company} · ${item.title} (${formatMonthRange(item.startDate, item.endDate)})`
          return evidence(prefix + item.id, `${title.replace(/\.$/, '')}. ${item.summary}\n\n• ${item.highlights.join('\n• ')}`, isProject ? item.title : item.company, `${path}#${item.id}`, prefix + item.id)
        }),
        evidence(isProject ? 'project_catalogue' : 'internship_history', overview, isProject ? 'Projects' : 'Experience', path),
      ]
    }
    default: return []
  }
}

export const archive = Object.keys(agentTools).flatMap(tool =>
  collectEvidence(tool).map(record => ({ ...record, tool })))

const broadWords = new Set('cem sarp takim project projects work latest current recent help did accomplishment accomplish describe type subject subjects experience listed right now'.split(' '))
const reliableTool = {
  education: 'get_education', contact: 'get_contact', projects: 'get_projects', experience: 'get_experience',
}
const aliases = {
  current_degree: 'education university degree masters study postgraduate subject',
  completed_degree: 'education university degree bachelor graduate major graduation subject',
  public_location: 'location living live based city country located',
  cv_download: 'cv resume resume download copy',
  cip101: 'child children volunteering volunteer helping school pupils mentoring',
  internship_history: 'internship employment employer job roles companies latest work experience',
  project_catalogue: 'projects count how many portfolio total list',
}

function terms(text) {
  return new Set(normalize(text).split(' ').filter(token => token && !STOP_WORDS.has(token) && !broadWords.has(token))
    .map(token => token.replace(/([a-z]{3,})ies$/, '$1y').replace(/([a-z]{3,}[^isu])s$/, '$1')))
}

function rankEvidence(question, fallback) {
  const named = new Set(findNamedPortfolioEntries(question).map(({ id }) => id))
  const query = terms(question)
  const comparison = /\b(compare|versus|both)\b/.test(normalize(question))
  const ranked = archive.map(record => {
    const words = terms(record.answer + ' ' + (aliases[record.id] ?? ''))
    const label = terms(record.links[0]?.label || '')
    const score = [...query].reduce((sum, word) => sum + (label.has(word) ? 3 : words.has(word) ? 1 : 0), 0)
    return { ...record, score: score + (named.has(record.id) ? 12 : 0) }
  }).filter(record => record.score >= (query.size > 2 && !comparison ? 2 : 1)).sort((a, b) => b.score - a.score)

  const reference = fallback?.links?.[0]?.url
  if (fallback?.grounded && !fallback.blocked) {
    const source = fallback.sources?.[0] ?? ''
    const section = reference?.split(/[\/#]/)[1]
    const tool = source.startsWith('Education') ? 'get_education'
      : source === 'About' || reference?.endsWith('.pdf') || reference?.startsWith('https:') ? 'get_contact'
      : reliableTool[section]
    if (tool) ranked.unshift({ ...fallback, tool, id: 'verified_fact', score: 20 })
  }
  return ranked
}

export async function answerWithPortfolioAgent(question, previousTopic, infer, fallback = buildAnswer(question, previousTopic)) {
  if (fallback.blocked || fallback.linkRequest) return null
  const clauses = question.split(/(?:,\s*|\s+)and\s+(?=(?:what|which|where|when|how|did|does|can)\b)/i)
  if (clauses.length === 2) {
    const results = []
    let handled = false
    for (const clause of clauses) {
      const verified = buildAnswer(clause, previousTopic)
      const response = verified.blocked || verified.linkRequest ? null : await answerQuestion(clause, previousTopic, infer, verified)
      handled ||= Boolean(response)
      results.push(response ?? verified)
    }
    if (!handled) return null
    return {
      usedModel: results.some(result => result.usedModel),
      answer: results.map(({ answer }) => answer).join('\n\n'),
      links: [...new Map(results.flatMap(({ links = [] }) => links).map(link => [link.url, link])).values()],
    }
  }
  if (fallback.direct) return null
  return answerQuestion(question, previousTopic, infer, fallback)
}

async function answerQuestion(question, previousTopic, infer, fallback) {
  const ranked = rankEvidence(question, fallback)
  const context = fallback.usesPreviousTopic ? previousTopic : undefined
  const abstention = fallback.grounded ? null : buildLowConfidenceAnswer()
  if (!ranked.length) return null
  const compound = /\b(?:and|versus|compare|both)\b/.test(normalize(question))
  const verified = ranked[0].id === 'verified_fact'
  const named = new Set(findNamedPortfolioEntries(question).map(({ id }) => id))
  const suitable = verified && (!compound || fallback.usesPreviousTopic)
    ? ranked.slice(0, 1)
    : ranked.filter(record => record.score >= Math.max(1, Math.min(3, ranked[0].score - 1))).slice(0, 8)
  const toolOptions = Object.fromEntries([...new Set(suitable.map(({ tool }) => tool))].map(tool => [
    tool, `${agentTools[tool]} Evidence: ${suitable.filter(record => record.tool === tool).map(({ id }) => id).join(', ')}.`,
  ]))
  const choices = await infer('plan', { question, ...(context && { previousTopic: context }), tools: toolOptions })
  if (!Array.isArray(choices)) return null
  const tools = [...new Set(choices)].filter(choice => typeof choice === 'string' && Object.hasOwn(toolOptions, choice)).slice(0, 2)
  const requiredTools = suitable.filter(({ id }) => named.has(id)).map(({ tool }) => tool)
  const dispatchedTools = [...new Set([...requiredTools, ...tools])].slice(0, 2)
  const dispatched = new Set(dispatchedTools.flatMap(tool => collectEvidence(tool).map(({ id }) => id)))
  const records = suitable.filter(({ id, tool }) => dispatched.has(id) ||
    (id === 'verified_fact' && dispatchedTools.includes(tool)))
  if (!records.length) return choices.length === 0 ? abstention : null
  const selected = await infer('evidence', {
    question, ...(context && { previousTopic: context }),
    records: records.map(({ id, answer }) => ({ id, text: answer.slice(0, 520) })),
  })
  if (!Array.isArray(selected)) return null
  const matches = records.filter(({ id }) => selected.includes(id))
  if (verified && !matches.some(({ id }) => id === 'verified_fact')) return null
  if (!matches.length) return selected.length === 0 ? abstention : null
  const used = matches.slice(0, compound || /\b(universities|degrees|projects|internships|languages)\b/.test(normalize(question)) ? 3 : 1)
  return {
    usedModel: true,
    answer: used.map(({ answer }) => answer).join('\n\n'),
    links: [...new Map(used.flatMap(({ links }) => links).map(link => [link.url, link])).values()],
    topic: used.length === 1 ? used[0].topic : undefined,
  }
}
