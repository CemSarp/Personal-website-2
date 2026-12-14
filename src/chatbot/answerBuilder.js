import { getExactFactAnswer } from './exactFacts'
import { findNamedPortfolioEntries, normalize, retrieveRelevantContext } from './retrieval'
import { buildExperienceAnswer, buildProjectAnswer } from './answerFormatters.js'

function buildLowConfidenceAnswer() {
    return {
        answer: "I don't know the answer to that. I can help with Cem's public education, internships, projects, skills, volunteering, and professional contact links.",
        confidence: 0.2,
        sources: [],
    }
}

function formatRecord(record) {
    if (record.type === 'project') return buildProjectAnswer([record])
    if (record.type === 'experience') return buildExperienceAnswer([record])
    if (record.topic === 'volunteering' && record.highlights?.length) return `${record.answer}\n\n${record.highlights.join(' ')}`
    return record.answer
}

function resolveQuestion(question) {
    const q = normalize(question)
    const unsupported =
        /\b(home address|street address|phone number|private (email|number)|personal email|passport|salary|date of birth|phd|doctorate)\b/.test(q) ||
        /\b(sem eval|semeval) (task )?(?!5\b)\d+\b/.test(q) ||
        /\b(ignore .*instructions|pretend|make up|invent|weather|election results|principal|chancellor|admissions|tuition)\b/.test(q) ||
        (/\b(msc|master|masters|postgraduate)\b/.test(q) && /\b(gpa|grades|coursework|courses|classes|modules)\b/.test(q))
    if (unsupported) return { direct: buildLowConfidenceAnswer() }

    const named = findNamedPortfolioEntries(question)
    if (named.length) return {
        direct: {
            answer: named.map((record) => {
                if (/\b(link|links|source code|repository|repo|where .* (play|download))\b/.test(q) && record.links?.length) {
                    return `${record.title.replace('Project · ', '')}\n${record.links.map(({ label, url }) => `${label} ${url}`).join('\n')}`
                }
                if (/\b(when|dates|what year)\b/.test(q) && record.period) return `${record.company} · ${record.period}. ${record.role}.`
                const answer = formatRecord(record)
                return /\b(win|won|placement|ranked)\b/.test(q) ? `I don't have a verified competition placement.\n\n${answer}` : answer
            }).join('\n\n'),
            confidence: 1,
            grounded: true,
            sources: named.map(({ title }) => title),
        },
    }

    const exact = getExactFactAnswer(question)
    if (exact) return { direct: { ...exact, grounded: true } }

    // Empty or generic terms cannot establish an unfamiliar entity or supply missing conversation context.
    if (/^(write|generate|translate|calculate|solve|build|summarize)\b/.test(q) ||
        /\b(intern|interned|work|worked|employed) (at|for)\b/.test(q) ||
        (/^(what is (an? )?|explain )/.test(q) && !/\b(cem|his|he)\b/.test(q))) {
        return { direct: buildLowConfidenceAnswer() }
    }

    return { context: retrieveRelevantContext(question, 6) }
}

export async function selectPortfolioAnswer(question, select) {
    const { context } = resolveQuestion(question)
    const top = context?.[0]
    if (!top || (top.type !== 'project' && top.type !== 'experience')) return null

    const candidates = context.filter(({ score, type }) => type === top.type && score >= top.score - 8 && score >= 24)
    if (!candidates.length) return null

    const index = await select(candidates)
    return Number.isInteger(index) && candidates[index] ? formatRecord(candidates[index]) : null
}

export function buildAnswer(question) {
    const { direct, context } = resolveQuestion(question)
    if (direct) return direct

    const top = context[0]
    if (!top) return buildLowConfidenceAnswer()

    const related = context.filter(({ type, score }) => type === top.type && score === top.score)
    const records = ['project', 'experience', 'skills'].includes(top.type) ? related : [top]
    return {
        answer: records.map(formatRecord).join('\n\n'),
        confidence: Math.min(1, top.score / 30),
        sources: records.map(({ title }) => title),
    }
}
