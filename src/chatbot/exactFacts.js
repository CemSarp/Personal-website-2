import { education, profile } from '../content/profile.js'
import skills from './skills.json'
import coursework from './coursework.json'
import faq from './faq.json'
import { experiences, featuredProjects, projects } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'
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
    const q = normalize(question).replace(/\bintership(s?)\b/g, 'internship$1')
    const greeting = /^(?:hello|hey|hi|hiya|good (?:morning|afternoon|evening))(?: there)?$/.test(q)
    if (greeting || /^(?:help|what can (?:i ask(?: you)?|you (?:do|answer|help (?:me )?with))|how can you help(?: me)?)$/.test(q)) {
        const intro = greeting ? 'Hi! ' : ''
        return fact(intro + 'Ask me about Cem’s projects, internships, education, skills or contact details. Try “What are his projects?” or “Where did he intern?”', 'Portfolio Q&A')
    }
    const personal = aboutCem.test(q)
    const latestRole = /\b(latest|recent|last|most recent) (?:work experience|experience|job|role|internship)\b/
    if ((personal || q.split(' ').length <= 3) && latestRole.test(q) && experiences.length) {
        const { id, title, company, startDate, endDate, summary } = experiences[0]
        return fact(`His most recent listed role was ${title} at ${company} (${formatMonthRange(startDate, endDate)}). ${summary}`, company, `/experience#${id}`)
    }
    if (/^how many (?:portfolio |listed )?projects(?: does (?:he|cem) have| are (?:there|listed|on (?:his|the) (?:site|portfolio)))?$/.test(q)) {
        return fact(`There are ${projects.length} projects listed on his portfolio, including ${featuredProjects.length} featured projects.`, 'Projects', '/projects')
    }
    if (/^(?:where (?:is )?(?:he|cem)(?: currently)? (?:based|located)|where does (?:he|cem) live)(?: right now| currently| now)?$/.test(q)) {
        return fact(`Cem is based in ${profile.location}.`, 'About', '/about')
    }
    if (personal && /\bvolunteer(?:ed|ing)?\b/.test(q)) {
        const volunteering = faq.find(({ question }) => question.includes('volunteering'))
        return fact(volunteering.answer.replace(/^Yes\. /, ''), 'CIP101', '/projects#cip101-volunteer-project')
    }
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
        if (/^(internships|where did (he|cem) (intern|work|(?:do|did|complete) (?:his )?internships?)|where has (he|cem) worked)$/.test(q) ||
            /\b(his (internships|experience)|internship companies|companies did (he|cem) intern)\b/.test(q)) {
            return fact(`He interned at ${experiences.map(({ company }) => company).join(', ')}.`, 'Experience', '/experience')
        }
        const asksIfProjects = /^(?:does|did) (?:he|cem) have (?:any |some )?projects?$/.test(q)
        const asksWhichProjects = /^(?:what|which) (?:are|were) (?:his|cem s) projects$/.test(q) ||
            /^(?:what|which) projects (?:does|did) (?:he|cem) (?:have|do|build|make|work on)$/.test(q)
        if (asksIfProjects || asksWhichProjects) {
            const prefix = asksIfProjects ? 'Yes. ' : ''
            return fact(prefix + `Cem has ${projects.length} projects listed, including ${featuredProjects.map(({ title }) => title).join(', ')}`, 'All projects', '/projects')
        }
        if (/^(projects|what has (he|cem) built|what projects has (he|cem) built)$/.test(q) ||
            /\b(his (featured|recent|top) projects|show me his projects|list his projects)\b/.test(q)) {
            return fact(`Featured projects include ${featuredProjects.map(({ title }) => title).join(', ')}. The full list is at https://cemsarptakim.com/projects.`, 'Projects')
        }
        const bothUniversities = /\b(?:which|what) universities\b/.test(q) && /\b(attend(?:ed|s)?|study|studied|studies|went)\b/.test(q)
        if (/^(?:when|where) (?:did|has) (?:he|cem) graduat(?:e|ed)\b/.test(q) && !mastersFocus.test(q)) {
            return fact(`Cem graduated from ${undergraduate.university} in ${undergraduate.completed} with a ${undergraduate.degree}.`, 'Education', '/about')
        }
        const graduationStatus = /\b(?:did|has) (?:he|cem) (?:already )?graduat(?:e|ed)\b|\b(?:is|was) (?:he|cem) (?:already )?a graduate\b/.test(q)
        if (graduationStatus && !mastersFocus.test(q) && !undergraduateFocus.test(q)) {
            return fact(`Yes. ${answers.undergraduate} ${answers.masters}`, 'Education', '/about')
        }
        if (bothUniversities || (mastersFocus.test(q) && undergraduateFocus.test(q))) {
            return fact(`${answers.masters} ${answers.undergraduate}`, 'Education', '/about')
        }
        if (undergraduateFocus.test(q) || (!mastersFocus.test(q) && /\b(?:what was (?:his|cem s) major|where did (?:he|cem) (?:study|graduate)|when did (?:he|cem) graduate)\b/.test(q))) {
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
