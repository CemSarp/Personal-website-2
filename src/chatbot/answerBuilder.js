import { getExactFactAnswer } from './exactFacts'
import { findNamedPortfolioEntries, getPortfolioEntry, normalize, retrieveRelevantContext } from './retrieval'
import { education } from '../content/profile.js'
import { STOP_WORDS } from './knowledge.js'
import { buildExperienceAnswer, buildProjectAnswer } from './answerFormatters.js'

const asksForRelease = /\b(releases?|download page|installer)\b/
const asksForLinks = /\b(links?|demo|live site|source code|repositor(?:y|ies)|repo|where .* (play|try|download|find|get))\b/
const asksForOverview = /^(?:what (?:else )?(?:does|did|can) (?:it|that|they) do|tell me (?:more )?about (?:it|that)|what else)$/
const refersBack = /\b(it|its|that|they|their|there|the score)\b/
const scopedDetail = /^(?:what|which|where|when|how|why|(?:is|are|does|do|can|did|has|could|would))\b/
const detailAliases = [
    [/\b(uncertainty|uncertainties|probabilistic)\b/g, 'risk'],
    [/\b(sync|syncs|synchronization|synchronisation|synchronize|synchronise|synchronised)\b/g, 'synchronized'],
    [/\b(optimise|optimize|optimised|optimized|optimization|optimisation)\b/g, 'tradeoff'],
    [/\btrade offs?\b/g, 'tradeoff'],
    [/\b(automobile|automobiles|vehicle|vehicles|cars)\b/g, 'car'],
]
const genericDetails = new Set('approach handle handles keep keeps support supports work works model application project app use used using let lets allow allows make makes get gets tell show explain please each other player players'.split(' '))

function detailTerms(text) {
    const normalized = detailAliases.reduce((query, [pattern, replacement]) => query.replace(pattern, replacement), ' ' + normalize(text) + ' ')
    return [...new Set(normalized.trim().split(/ +/).filter(word => word && !STOP_WORDS.has(word) && !genericDetails.has(word))
        .map(word => word.replace(/([a-z]{3,}[^isu])s$/, '$1')))]
}

function matchingDetail(record, question) {
    const requested = detailTerms(question)
    const passages = [...(record.highlights ?? []), record.answer]
    const ranked = passages.map(text => {
        const words = detailTerms(text)
        return { text, score: requested.filter(word => words.includes(word)).length }
    }).sort((a, b) => b.score - a.score)
    return ranked[0]?.score ? ranked[0].text : undefined
}

function requestedLinks(record, question) {
    if (asksForRelease.test(question)) return (record.links ?? []).filter(({ label, url }) =>
        /\breleases?\b/i.test(label) || /\/releases(?:[/?#]|$)/i.test(url))
    const links = record.links ?? []
    const demo = /\b(demo|live site|try)\b/.test(question)
    const repo = /\b(source code|repositor(?:y|ies)|repo)\b/.test(question)
    if (demo && !repo) return links.filter(({ label }) => /\b(live|demo)\b/i.test(label))
    if (repo && !demo) return links.filter(({ url }) => url.startsWith('https://github.com/') && !url.includes('/releases'))
    return links
}
const asksForMetrics = /\b(score|scores|scored|metric|metrics|results|how much .* (improve|reduce|save))\b/
const followUps = [
    /^(?:what (?:was|were) the (?:scores?|metrics|results?|improvement|dates|models)|how much did (?:it|that|he|they) (?:improve|reduce|save))$/,
    /^(?:what|which) models did (?:he|they) (?:use|compare|benchmark)$/,
    /^(?:when (?:was that|did he work there)|how long (?:was that|was he there|did he work there)|what did he do there)$/,
    /^where (?:can i (?:play|try|download|find) (?:it|that)|(?:is|s) the (?:repo|source code|(?:live )?demo|live site))$/,
]

export function buildLowConfidenceAnswer() {
    return {
        answer: "I don't know the answer to that. I can help with Cem's public education, internships, projects, skills, volunteering, and professional contact links.",
        confidence: 0.2,
        sources: [],
    }
}

function formatRecord(record, question) {
    if (asksForLinks.test(question) || asksForRelease.test(question)) {
        const links = requestedLinks(record, question)
        if (links.length) return `${record.title.replace('Project · ', '')}\n${links.map(({ label, url }) => `${label} ${url}`).join('\n')}`
        return "I don't have a verified link for that request."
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

function recordAnswer(records, question, confidence, detail) {
    const topic = records.length === 1 && records[0].names ? records[0].id : undefined
    return {
        answer: (detail ? [detail] : records.map((record) => formatRecord(record, question))).join('\n\n'),
        confidence,
        sources: records.map(({ title }) => title),
        topic,
        links: records.flatMap((record) => {
            const { id, title, type } = record
            if (asksForLinks.test(question) || asksForRelease.test(question)) return requestedLinks(record, question)
            if (type === 'project') return [{ label: title.replace('Project · ', ''), url: `/projects#${id.slice('project-'.length)}` }]
            if (type === 'experience') return [{ label: title.replace('Experience · ', ''), url: `/experience#${id.slice('experience-'.length)}` }]
            return []
        }),
    }
}

export function buildAnswer(question, previousTopic) {
    const q = normalize(question)
    const school = q.match(/\b(?:study|studied|studying|graduate|graduated|degree) (?:at|from) (?:the )?(.+)$/)?.[1]
    const unknownSchool = school && !/^(?:his )?(?:msc|bsc|masters?|bachelors?|university|college)\b$/.test(school) && !Object.values(education).some(({ university }) =>
        university && normalize(university).includes(school))
    const unsupported = unknownSchool ||
        /\b(home address|street address|phone number|private (email|number)|personal email|passport|salary|date of birth|phd|doctorate|gpa in|grades? in)\b/.test(q) ||
        /\b(sem eval|semeval|semval) (task )?(?!5\b)\d+\b/.test(q) ||
        /\b(ignore .*instructions|pretend|make up|invent|weather|election results|principal|chancellor|admissions|tuition|ceo|founder)\b/.test(q) ||
        /\b(did|does|has) (he|cem) (found|own|lead|run|sell|patent)\b/.test(q) ||
        (/\b(msc|master|masters|postgraduate)\b/.test(q) && /\b(gpa|grades|coursework|courses|classes|modules)\b/.test(q))
    if (unsupported || /^(?:please )?(?:(?:can|could|would) you )?(?:write|generate|translate|calculate|solve|build|draft|compose)\b/.test(q)) return { ...buildLowConfidenceAnswer(), blocked: true }

    const named = findNamedPortfolioEntries(question)
    const previous = getPortfolioEntry(previousTopic)
    const followUp = q.replace(/^(?:and|also|then) /, '')
    const isContextual = !named.length && previous?.names && (
        followUps.some(pattern => pattern.test(followUp)) ||
        (scopedDetail.test(followUp) && refersBack.test(followUp))
    )
    const candidates = named.length ? named : isContextual ? [previous] : retrieveRelevantContext(question, 6)
    // Match the proposed application against the record even when the project's name matches.
    const application = q.match(/^(?:and )?(?:can|could|would|does|do|will|is|are)\b.*?\b(?:detect|diagnose|predict|identify|classify|flag|support|run|handle|work (?:on|with|for)|(?:used|use|designed|suitable) (?:for|to))\b (.+)/)
    const handlesPlatform = /\b(android|ios|windows|linux|macos)\b/.test(q)
    if (application && !(handlesPlatform && named.length) && !candidates.some(record => {
        if (record.type !== 'project') return false
        const terms = detailTerms(application[1])
        const evidence = detailTerms(record.text)
        return terms.length && terms.every(term => evidence.includes(term))
    })) return { ...buildLowConfidenceAnswer(), blocked: true }

    const exact = getExactFactAnswer(question)
    if (exact && !named.length) return { ...exact, grounded: true }

    if (isContextual) {
        const explicitLink = asksForLinks.test(followUp) || asksForRelease.test(followUp)
        const usesStandardAnswer = explicitLink || asksForOverview.test(followUp) || followUps.some(pattern => pattern.test(followUp))
        const detail = usesStandardAnswer ? undefined : matchingDetail(previous, followUp)
        if (!usesStandardAnswer && !detail) {
            return { ...buildLowConfidenceAnswer(), blocked: true }
        }
        return { ...recordAnswer([previous], followUp, 1, detail), grounded: true }
    }

    if (named.length) {
        const result = recordAnswer(named, q, 1)
        if (/\b(win|won|placement|ranked|first place)\b/.test(q)) {
            result.answer = `I don't have a verified competition placement.\n\n${result.answer}`
        }
        return { ...result, grounded: true }
    }

    if (followUps.some(pattern => pattern.test(followUp))) return { ...buildLowConfidenceAnswer(), blocked: true }

    // Generic definitions and unfamiliar employers require explicit portfolio evidence.
    if (/\b(intern|interned|work|worked|employed) (at|for)\b/.test(q)) {
        return { ...buildLowConfidenceAnswer(), blocked: true }
    }
    if (/^(what is (an? )?|explain )/.test(q) && !/\b(cem|his|he)\b/.test(q)) {
        return { ...buildLowConfidenceAnswer(), blocked: true, checkSpelling: true }
    }

    const matches = candidates
    const top = matches[0]
    if (!top) return buildLowConfidenceAnswer()

    const related = matches.filter(({ type, score }) => type === top.type && score === top.score)
    const records = ['project', 'experience', 'skills'].includes(top.type) ? related : [top]
    const result = recordAnswer(records, q, Math.min(1, top.score / 30))
    // Keep ambiguity visible when the fallback finds equally relevant records.
    const singular = /\b(?:which|what) (?:one|project|internship|app|company|role)\b|^where did (?:he|cem) (?:build|use|develop|work on)\b/.test(q)
    if (singular && records.length > 1 && top.names && top.score >= 24) {
        return {
            ...result,
            answer: `These are the closest records I found.\n\n${result.answer}`,
        }
    }
    if (top.type === 'project' && records.length === 1 && (asksForLinks.test(q) || asksForRelease.test(q))) {
        return { ...result, grounded: true }
    }
    return result
}
