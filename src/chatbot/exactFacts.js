import { education, profile } from '../content/profile.js'
import skills from './skills.json'
import coursework from './coursework.json'
import faq from './faq.json'
import { experiences, featuredProjects } from '../content/index.js'
import { normalize } from './retrieval'

const { masters, undergraduate } = education
const mastersFocus = /\b(msc|master|masters|edinburgh|postgraduate|graduate degree)\b/
const undergraduateFocus = /\b(bachelor|bachelors|bsc|undergrad|undergraduate|sabanci|computer science and engineering)\b/
const aboutCem = /\b(cem|he|his|him|sarp|takim)\b/

const answers = {
    masters: `Cem is studying for an ${masters.degree} at the ${masters.university}. He started in ${masters.started} and expects to finish in ${masters.expected}.`,
    undergraduate: `He completed a ${undergraduate.degree} at ${undergraduate.university} in ${undergraduate.completed}, with a minor in ${undergraduate.minor}.`,
    languages: `Cem speaks ${skills.languages.map(({ name, level }) => `${name} (${level})`).join(', ')}. His IELTS score is 8.`,
}

function fact(answer, source, link) {
    return { answer, confidence: 1, sources: [source], links: link ? [{ label: source, url: link }] : [] }
}

export function getExactFactAnswer(question) {
    const q = normalize(question)
    const personal = aboutCem.test(q)
    const knownQuestion = faq.find(({ question }) => normalize(question) === q)
    if (knownQuestion) return fact(knownQuestion.answer, 'FAQ')

    if (/^(cv|resume|linkedin|github|contact)$/.test(q) ||
        /\b(contact|reach|message) (him|cem)\b/.test(q) ||
        (personal && /\b(cv|resume|linkedin|github|contact|get in touch)\b/.test(q))) {
        if (/\b(cv|resume)\b/.test(q)) return fact(`Download his public CV at https://cemsarptakim.com${profile.cv}.`, 'CV', profile.cv)
        if (/\blinkedin\b/.test(q)) return fact(`Cem’s LinkedIn profile is ${profile.linkedin}.`, 'LinkedIn', profile.linkedin)
        if (/\bgithub\b/.test(q)) return fact(`Cem’s GitHub profile is ${profile.github}.`, 'GitHub', profile.github)
        return fact('Use the portfolio contact form at https://cemsarptakim.com/contact.', 'Contact form', '/contact')
    }

    if (personal || /^(gpa|undergraduate gpa|ielts|ielts score|english|german|turkish|languages|minor|scholarship|education|degree|msc|masters|bsc|university of edinburgh|sabanci university|internships|projects|coursework)$/.test(q)) {
        if (/\b(gpa|grade point average)\b/.test(q)) {
            return fact(`His undergraduate GPA was ${undergraduate.gpa}.`, 'Education · GPA')
        }
        if (/\b(english|german|turkish|ielts|languages|language proficiency)\b/.test(q) && !/\b(programming|coding)\b/.test(q)) {
            return fact(answers.languages, 'Languages')
        }
        if (/\bminor\b/.test(q)) return fact(`His undergraduate minor was ${undergraduate.minor}.`, 'Education · Sabancı University')
        if (/\bscholarship\b/.test(q)) {
            return fact(`At ${undergraduate.university}, he received a ${undergraduate.scholarship}.`, 'Education · Sabancı University')
        }
        if (/\b(coursework|courses|classes)\b/.test(q)) {
            return fact(`Relevant coursework includes ${coursework.join(', ')}.`, 'Coursework')
        }
        if (/^(internships|where did (he|cem) (intern|work)|where has (he|cem) worked)$/.test(q) ||
            /\b(his (internships|experience)|internship companies|companies did (he|cem) intern)\b/.test(q)) {
            return fact(`He interned at ${experiences.map(({ company }) => company).join(', ')}.`, 'Experience')
        }
        if (/^(projects|what has (he|cem) built|what projects has (he|cem) built)$/.test(q) ||
            /\b(his (featured|recent|top) projects|show me his projects|list his projects)\b/.test(q)) {
            return fact(`Featured projects include ${featuredProjects.map(({ title }) => title).join(', ')}. The full list is at https://cemsarptakim.com/projects.`, 'Projects')
        }
        if (mastersFocus.test(q) && undergraduateFocus.test(q)) {
            return fact(`${answers.masters} ${answers.undergraduate}`, 'Education')
        }
        if (undergraduateFocus.test(q) || /\b(where did (he|cem) (study|graduate)|when did (he|cem) graduate)\b/.test(q)) {
            return fact(answers.undergraduate, 'Education · Sabancı University')
        }
        if (mastersFocus.test(q) || /\b(major|study|studies|studying|will (he|cem) graduate)\b/.test(q)) {
            return fact(answers.masters, 'Education · University of Edinburgh')
        }
        if (/\b(education|degree|university|college|who is cem)\b/.test(q)) {
            return fact(`${answers.masters} ${answers.undergraduate}`, 'Education')
        }
    }

    return null
}
