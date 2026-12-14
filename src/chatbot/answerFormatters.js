export function buildProjectAnswer(projects) {
  return projects
    .map((project) => {
      const tech = project.tags?.length ? ` Technologies/topics: ${project.tags.join(', ')}.` : ''
      const highlights = project.highlights?.length ? `\n\n• ${project.highlights.join('\n• ')}` : ''
      return `${project.answer}${highlights}${tech && `\n\n${tech.trim()}`}`
    })
    .join('\n\n')
}

export function buildExperienceAnswer(experiences) {
  return experiences
    .map((experience) => {
      const highlights = experience.highlights?.length ? `\n\n• ${experience.highlights.join('\n• ')}` : ''
      return `${experience.answer}${highlights}`
    })
    .join('\n\n')
}
