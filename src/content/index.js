import { sortNewestFirst } from './utils.js'

function contentId(filePath) {
  return filePath.split('/').at(-1).replace('.json', '')
}

function loadCollection(modules, dateField) {
  const entries = Object.entries(modules).map(([filePath, content]) => ({
    ...content,
    id: contentId(filePath),
  }))

  return sortNewestFirst(entries, dateField)
}

export const projects = loadCollection(
  import.meta.glob('./projects/*.json', { eager: true, import: 'default' }),
  'date',
)

export const featuredProjects = ['semeval-task-5', 'icf-control-center', 'label-and-co']
  .map((id) => projects.find((project) => project.id === id))
  .filter(Boolean)

export const experiences = loadCollection(
  import.meta.glob('./experiences/*.json', { eager: true, import: 'default' }),
  'startDate',
)
