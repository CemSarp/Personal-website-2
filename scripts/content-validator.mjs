import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i

function isDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false
  return new Date(`${value}T00:00:00.000Z`).toISOString().startsWith(value)
}

function isLink(value) {
  if (typeof value !== 'string') return false
  try {
    if (value.startsWith('/')) {
      const origin = 'https://cemsarptakim.com'
      return !value.startsWith('//') && new URL(value, origin).origin === origin
    }
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function requireText(entry, field, label, errors) {
  if (typeof entry[field] !== 'string' || !entry[field].trim()) {
    errors.push(`${label}.${field} must be a non-empty string`)
  }
}

function requireTextList(entry, field, label, errors) {
  if (!Array.isArray(entry[field]) || !entry[field].length || entry[field].some((item) => typeof item !== 'string' || !item.trim())) {
    errors.push(`${label}.${field} must be a non-empty list of strings`)
  }
}

function validateCommon(entry, label, errors, fields) {
  for (const field of fields) {
    requireText(entry, field, label, errors)
  }

  if (entry.accentColor !== undefined && (typeof entry.accentColor !== 'string' || !COLOR_PATTERN.test(entry.accentColor))) {
    errors.push(`${label}.accentColor must be a 6-digit hex color`)
  }

  requireTextList(entry, 'highlights', label, errors)
  requireTextList(entry, 'tags', label, errors)
}

function validateProjects(projects, errors) {
  const ids = new Set()

  projects.forEach((project, index) => {
    const label = `projects[${index}]`
    validateCommon(project, label, errors, ['id', 'title', 'category', 'summary'])

    if (!isDate(project.date)) errors.push(`${label}.date must be YYYY-MM-DD`)
    if (ids.has(project.id)) errors.push(`${label}.id must be unique`)
    ids.add(project.id)

    if (!Array.isArray(project.links)) {
      errors.push(`${label}.links must be a list`)
      return
    }

    project.links.forEach((link, linkIndex) => {
      const linkLabel = `${label}.links[${linkIndex}]`
      if (!link || typeof link !== 'object') {
        errors.push(`${linkLabel} must be an object`)
        return
      }
      requireText(link, 'label', linkLabel, errors)
      if (!isLink(link.url)) errors.push(`${linkLabel}.url must be an HTTPS or root-relative URL`)
    })
  })
}

function validateExperiences(experiences, errors) {
  const ids = new Set()

  experiences.forEach((experience, index) => {
    const label = `experiences[${index}]`
    validateCommon(experience, label, errors, ['id', 'title', 'summary'])
    for (const field of ['company', 'type', 'location']) requireText(experience, field, label, errors)

    if (!isDate(experience.startDate)) errors.push(`${label}.startDate must be YYYY-MM-DD`)
    if (experience.endDate && !isDate(experience.endDate)) errors.push(`${label}.endDate must be YYYY-MM-DD when provided`)
    if (experience.endDate && experience.startDate > experience.endDate) errors.push(`${label}.endDate must not be before startDate`)
    if (ids.has(experience.id)) errors.push(`${label}.id must be unique`)
    ids.add(experience.id)
  })
}

export function validateContent({ projects, experiences }) {
  const errors = []

  if (!Array.isArray(projects)) errors.push('projects must be a list')
  if (!Array.isArray(experiences)) errors.push('experiences must be a list')
  if (errors.length) return errors

  validateProjects(projects, errors)
  validateExperiences(experiences, errors)
  return errors
}

async function readCollection(directory) {
  const files = (await readdir(directory)).filter((file) => file.endsWith('.json')).sort()
  return Promise.all(files.map(async (file) => ({
    ...JSON.parse(await readFile(path.join(directory, file), 'utf8')),
    id: path.basename(file, '.json'),
  })))
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const [projects, experiences] = await Promise.all([
    readCollection(path.join(root, 'src/content/projects')),
    readCollection(path.join(root, 'src/content/experiences')),
  ])
  const errors = validateContent({ projects, experiences })

  if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
