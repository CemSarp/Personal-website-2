import { getExactFactAnswer } from './exactFacts'
import { findNamedPortfolioEntries, getPortfolioEntry, normalize, retrieveRelevantContext } from './retrieval'
import { buildExperienceAnswer, buildProjectAnswer } from './answerFormatters.js'

const asksForLinks = /\b(link|links|source code|repository|repo|where .* (play|download|find))\b/
const asksForMetrics = /\b(score|scores|scored|metric|metrics|results|how much .* (improve|reduce|save))\b/
const followUps = [
    /^(?:what (?:was|were) the (?:scores?|metrics|results?|improvement|dates|models)|how much did (?:it|that|he|they) (?:improve|reduce|save))$/,
    /^(?:what|which) models did (?:he|they) (?:use|compare|benchmark)$/,
    /^(?:when (?:was that|did he work there)|how long (?:was that|was he there|did he work there)|what did he do there)$/,
    /^where (?:can i (?:play|download|find) (?:it|that)|is the (?:repo|source code)|s the (?:repo|source code))$/,
]

function buildLowConfidenceAnswer() {
    return {
        answer: "I don't know the answer to that. I can help with Cem's public education, internships, projects, skills, volunteering, and professional contact links.",
        confidence: 0.2,
        sources: [],
    }
}

function formatRecord(record, question) {
    if (asksForLinks.test(question) && record.links?.length) {
        return `${record.title.replace('Project · ', '')}\n${record.links.map(({ label, url }) => `${label} ${url}`).join('\n')}`
    }
    if (/\b(when|dates|what year|how long)\b/.test(question) && record.period) {
        return `${record.company} · ${record.period}. ${record.role}.`
    }

    if (asksForMetrics.test(question)) {
        const results = record.highlights?.filter((fact) => /\d+(?:\.\d+)?%|\b(scored|accuracy)\b.*\d+\.\d+|\d+\.\d+.*\baccuracy\b/.test(fact))
        if (results?.length) return results.join(' ')
        return "I don't have a verified score or measured improvement for that work."
    }
    if (/\b(?:what|which) (?:vision |ai )?models\b|\bwhat were the models\b/.test(question) && record.type === 'experience') {
        const comparison = record.highlights?.find((fact) => /\b(compared|benchmarked|evaluated)\b/i.test(fact))
        if (comparison) return comparison
    }

    if (record.type === 'project') {
        const platform = question.match(/\b(android|ios|windows|linux|macos)\b/)
        if (platform && /\b(available|run|runs|support|supports|version|build)\b/.test(question) && !normalize(record.text).includes(platform[0])) {
            return `I don't have a verified ${platform[0]} version listed. ${record.answer}`
        }
        return buildProjectAnswer([record])
    }
    if (record.type === 'experience') return buildExperienceAnswer([record])
    if (record.topic === 'volunteering' && record.highlights?.length) return `${record.answer}\n\n${record.highlights.join(' ')}`
    return record.answer
}

function recordAnswer(records, question, confidence) {
    const topic = records.length === 1 && records[0].names ? records[0].id : undefined
    return {
        answer: records.map((record) => formatRecord(record, question)).join('\n\n'),
        confidence,
        sources: records.map(({ title }) => title),
        topic,
        links: records.flatMap(({ id, title, type, links }) => {
            if (links?.length && asksForLinks.test(question)) return links
            if (type === 'project') return [{ label: title.replace('Project · ', ''), url: `/projects#${id.slice('project-'.length)}` }]
            if (type === 'experience') return [{ label: title.replace('Experience · ', ''), url: `/experience#${id.slice('experience-'.length)}` }]
            return []
        }),
    }
}

export function buildAnswer(question, previousTopic) {
    const q = normalize(question)
    const unsupported =
        /\b(home address|street address|phone number|private (email|number)|personal email|passport|salary|date of birth|phd|doctorate|gpa in|grades? in)\b/.test(q) ||
        /\b(sem eval|semeval|semval) (task )?(?!5\b)\d+\b/.test(q) ||
        /\b(ignore .*instructions|pretend|make up|invent|weather|election results|principal|chancellor|admissions|tuition|ceo|founder)\b/.test(q) ||
        /\b(did|does|has) (he|cem) (found|own|lead|run|sell|patent)\b/.test(q) ||
        (/\b(msc|master|masters|postgraduate)\b/.test(q) && /\b(gpa|grades|coursework|courses|classes|modules)\b/.test(q))
    if (unsupported) return buildLowConfidenceAnswer()

    const named = findNamedPortfolioEntries(question)
    if (named.length) {
        const result = recordAnswer(named, q, 1)
        if (/\b(win|won|placement|ranked|first place)\b/.test(q)) {
            result.answer = `I don't have a verified competition placement.\n\n${result.answer}`
        }
        return { ...result, grounded: true }
    }

    const exact = getExactFactAnswer(question)
    if (exact) return { ...exact, grounded: true }

    const previous = getPortfolioEntry(previousTopic)
    if (followUps.some((pattern) => pattern.test(q.replace(/^and /, '')))) {
        if (!previous?.names) return buildLowConfidenceAnswer()
        return { ...recordAnswer([previous], q, 1), grounded: true }
    }

    // A generic term cannot establish an unfamiliar entity or supply missing conversation context.
    if (/^(write|generate|translate|calculate|solve|build|summarize)\b/.test(q) ||
        /\b(intern|interned|work|worked|employed) (at|for)\b/.test(q) ||
        (/^(what is (an? )?|explain )/.test(q) && !/\b(cem|his|he)\b/.test(q))) {
        return buildLowConfidenceAnswer()
    }

    const context = retrieveRelevantContext(question, 6)
    const top = context[0]
    if (!top) return buildLowConfidenceAnswer()

    const related = context.filter(({ type, score }) => type === top.type && score === top.score)
    const records = ['project', 'experience', 'skills'].includes(top.type) ? related : [top]
    const result = recordAnswer(records, q, Math.min(1, top.score / 30))
    // Ask the model to resolve ambiguity only after retrieval has tied credible records.
    const singular = /\b(?:which|what) (?:one|project|internship|app|company|role)\b|^where did (?:he|cem) (?:build|use|develop|work on)\b/.test(q)
    if (singular && records.length > 1 && top.names && top.score >= 24) {
        return {
            ...result,
            answer: `These are the closest records I found.\n\n${result.answer}`,
            candidates: records,
        }
    }
    return result
}

export async function selectPortfolioAnswer(question, select, prepared = buildAnswer(question)) {
    if (!prepared.candidates) return null

    const { candidates } = prepared
    const index = await select(candidates)
    if (!Number.isInteger(index) || !candidates[index]) return null

    // Reject choices that follow a position instead of the record.
    const reversedIndex = await select([...candidates].reverse())
    if (reversedIndex !== candidates.length - 1 - index) return null
    return recordAnswer([candidates[index]], normalize(question), prepared.confidence)
}
