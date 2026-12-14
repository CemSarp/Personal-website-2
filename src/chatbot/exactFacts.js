import { education } from '../content/profile.js'
import skills from './skills.json'
import coursework from './coursework.json'
import { experiences } from '../content/index.js'

const internshipCompanies = experiences
    .filter((item) => item.type === 'Internship')
    .map((item) => item.company)

const languageMap = Object.fromEntries(
    skills.languages.map((lang) => [lang.name.toLowerCase(), lang])
)

export const EXACT_FACTS = {
    masters: education.masters,
    undergraduate: education.undergraduate,
    englishLevel: languageMap.english?.level || 'C1',
    ielts: '8',
    germanLevel: languageMap.german?.level || 'A2',
    turkishLevel: languageMap.turkish?.level || 'Native',
    internshipCompanies,
    coursework,
}

function normalize(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9çğıöşü\s/.-]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

export function getExactFactAnswer(question) {
    const q = normalize(question)

    if (/\b(gpa|grade point average)\b/.test(q)) {
        return {
            answer: `His undergraduate GPA was ${EXACT_FACTS.undergraduate.gpa}.`,
            confidence: 1,
            sources: ['Exact Fact · GPA'],
        }
    }

    if (/\b(ielts)\b/.test(q)) {
        return {
            answer: `His IELTS score is ${EXACT_FACTS.ielts}.`,
            confidence: 1,
            sources: ['Exact Fact · IELTS'],
        }
    }

    if (/\b(english level|english|language proficiency)\b/.test(q) && !/\bgerman\b/.test(q) && !/\bturkish\b/.test(q)) {
        return {
            answer: `His English level is ${EXACT_FACTS.englishLevel}, and his IELTS score is ${EXACT_FACTS.ielts}.`,
            confidence: 1,
            sources: ['Exact Fact · English'],
        }
    }

    if (/\bgerman\b/.test(q)) {
        return {
            answer: `His German level is ${EXACT_FACTS.germanLevel}.`,
            confidence: 1,
            sources: ['Exact Fact · German'],
        }
    }

    if (/\bturkish\b/.test(q)) {
        return {
            answer: `Turkish is his native language.`,
            confidence: 1,
            sources: ['Exact Fact · Turkish'],
        }
    }

    const { masters, undergraduate } = EXACT_FACTS
    if (/\bminor\b/.test(q)) {
        return {
            answer: `His undergraduate minor was ${undergraduate.minor}.`,
            confidence: 1,
            sources: ['Education · Sabancı University'],
        }
    }

    if (/\b(bachelor|bachelors|bsc|undergrad|undergraduate|sabancı|sabanci|computer science and engineering)\b/.test(q)) {
        return {
            answer: `He completed a ${undergraduate.degree} at ${undergraduate.university} in ${undergraduate.completed}, with a minor in ${undergraduate.minor}.`,
            confidence: 1,
            sources: ['Education · Sabancı University'],
        }
    }

    if (/\b(major|msc|master|masters|edinburgh|graduate degree|postgraduate|what does he study|what is he studying|field of study|department|university|college|graduate|graduation)\b/.test(q) && !/\b(high school|school project|university project)\b/.test(q)) {
        return {
            answer: `He is studying for an ${masters.degree} at the ${masters.university}, with expected completion in ${masters.expected}.`,
            confidence: 1,
            sources: ['Education · University of Edinburgh'],
        }
    }

    if (/\b(where did he intern|internships|internship companies|companies did he intern)\b/.test(q)) {
        return {
            answer: `He has internship experience at ${EXACT_FACTS.internshipCompanies.join(', ')}.`,
            confidence: 1,
            sources: ['Exact Fact · Internship Companies'],
        }
    }

    if (/\b(coursework|courses|classes)\b/.test(q)) {
        return {
            answer: `Relevant coursework includes ${EXACT_FACTS.coursework.join(', ')}.`,
            confidence: 1,
            sources: ['Exact Fact · Coursework'],
        }
    }

    return null
}
