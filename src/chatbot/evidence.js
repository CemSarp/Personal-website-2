import { experiences, projects } from '../content/index.js'
import { formatMonthRange } from '../content/utils.js'
import skills from './skills.json'
import coursework from './coursework.json'
import activities from './extracurriculars.json'
import { callPortfolioTool, portfolioTools } from './tools.js'
const collections = { projects, experiences }

function evidence(id, answer, label, url, topic) {
  return { id, answer, links: url ? [{ label, url }] : [], topic }
}

function collectEvidence(tool) {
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

export const archive = [...portfolioTools.map(tool => tool.function.name), 'get_background'].flatMap(tool =>
  collectEvidence(tool).map(record => ({ ...record, tool })))
