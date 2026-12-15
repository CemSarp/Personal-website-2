import { buildKnowledgeBase, STOP_WORDS } from './knowledge'

const KNOWLEDGE_BASE = buildKnowledgeBase()
const entriesById = new Map(KNOWLEDGE_BASE.map((entry) => [entry.id, entry]))

export function getPortfolioEntry(id) {
    return entriesById.get(id)
}
const generic = new Set('cem sarp takim takım project projects built build building worked used work use portfolio app apps internship internships intern experience experiences companies company tell show list details detailed detail involved about know help like using uses someone see which'.split(' '))

export function normalize(text) {
    return String(text || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .replace(/ı/g, 'i')
        .replace(/\b(?:[a-z]\.){2,}[a-z]\b/g, (initials) => initials.replaceAll('.', ''))
        .replace(/[^a-z0-9+#]+/g, ' ')
        .trim()
}

export function keywords(text) {
    const terms = normalize(text).split(' ').filter((word) => word && !STOP_WORDS.has(word) && !generic.has(word))
    return new Set(terms.map((word) => word.replace(/([a-z]{3,}[^isu])s$/, '$1')))
}

const indexed = KNOWLEDGE_BASE.map((entry) => ({
    entry,
    searchable: keywords(entry.keywords.join(' ')),
    required: entry.type === 'tech-link' ? normalize(entry.title.split(' · ')[1]) : '',
}))

const technologies = new Set(indexed.map(({ required }) => required).filter(Boolean))

export function retrieveRelevantContext(question, limit = 4) {
    const q = normalize(question)
    const terms = keywords(question)
    const context = []
    const asksProjects = /\b(which|what) projects?\b/.test(q)
    const asksExperience = /\b(which|what) (internship|company|role)\b/.test(q)
    const pair = q.match(/\b(?:uses?|used|using) (?:both )?(.+?) and (.+)$/)?.slice(1)
    const requiresBoth = asksProjects && pair?.every((term) => technologies.has(term))
    const asksTechnology = /\b(used|uses|using|technology|technologies|stack|know)\b/.test(q) || terms.size === 1

    for (const { entry, searchable, required } of indexed) {
        if ((asksProjects && entry.type !== 'project') || (asksExperience && entry.type !== 'experience')) continue
        if (requiresBoth && !pair.every((term) => entry.tags?.some((tag) => normalize(tag) === term))) continue
        if (required && !` ${q} `.includes(` ${required} `)) continue
        const matches = [...terms].filter((term) => searchable.has(term))
        if (!matches.length) continue
        // A format alone cannot establish the requested subject (e.g. a game about farming).
        if (terms.size > 1 && matches.length === 1 && /^(game|tool|system|model|platform|software)$/.test(matches[0])) continue
        if (matches.length < 2 && terms.size > 2 && !required) continue
        context.push({ ...entry, score: matches.length * 8 + entry.priority + (required && asksTechnology ? 8 : 0) })
    }

    return context.sort((a, b) => b.score - a.score).slice(0, limit)
}

const aliases = {
    'project-icf-control-center': ['icf', 'icf gui'],
    'project-label-and-co': ['label and co', 'label-co', 'label & company'],
    'project-carbonopt-ai': ['carbonopt', 'carbon opt', 'adahack', 'simplemen', 'simple men'],
    'project-pump-it-up': ['pump it up'],
    'experience-bnt-pro-network-systems': ['bnt'],
    'experience-aselsan-image-processing': ['aselsn', 'aselan'],
    'project-semeval-task-5': ['semeval', 'sem eval', 'semval'],
}

export function findNamedPortfolioEntries(question) {
    const query = ` ${normalize(question)} `
    return KNOWLEDGE_BASE.filter(({ id, names }) => names?.some((name) =>
        query.includes(` ${normalize(name)} `)
    ) || aliases[id]?.some((name) => query.includes(` ${normalize(name)} `)))
}
