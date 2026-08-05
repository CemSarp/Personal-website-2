export function buildProjectAnswer(projects) {
  return projects
    .map((project) => {
      const tech = project.tags?.length ? ` Technologies/topics: ${project.tags.join(', ')}.` : ''
      const highlights = project.highlights?.length ? ` Key highlights: ${project.highlights.slice(0, 3).join(' ')}` : ''
      return `${project.answer}${tech}${highlights}`
    })
    .join('\n\n')
}

export function buildExperienceAnswer(experiences) {
  return experiences
    .map((experience) => {
      const highlights = experience.highlights?.length ? ` Highlights: ${experience.highlights.slice(0, 2).join(' ')}` : ''
      return `${experience.answer}${highlights}`
    })
    .join('\n\n')
}
