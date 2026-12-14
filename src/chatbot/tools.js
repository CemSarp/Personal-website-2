import { education, profile } from '../content/profile.js'

function defineTool(name, description, idDescription) {
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties: idDescription ? { id: { type: 'string', description: idDescription, maxLength: 80 } } : {},
        additionalProperties: false,
      },
    },
  }
}

export const portfolioTools = [
  defineTool('get_education', "Read Cem Sarp Takım's degrees, dates, and undergraduate details."),
  defineTool('get_projects', 'Read project descriptions, contributions, technologies, and links.', 'Exact project ID. Omit to list all projects.'),
  defineTool('get_experience', 'Read internship roles, locations, dates, and contributions.', 'Exact experience ID. Omit to list all experiences.'),
  defineTool('get_contact', 'Read the public portfolio contact, GitHub, LinkedIn, and CV links.'),
]

export function callPortfolioTool(name, args, { projects, experiences }) {
  const definition = portfolioTools.find((tool) => tool.function.name === name)
  if (!definition || !args || typeof args !== 'object' || Array.isArray(args)) return undefined

  const properties = definition.function.parameters.properties
  if (!Object.entries(args).every(([key, value]) =>
    Object.hasOwn(properties, key) && typeof value === 'string' && value.length > 0 && value.length <= 80
  )) return undefined

  switch (name) {
    case 'get_education': return education
    case 'get_contact': return { ...profile, contact: '/contact' }
    case 'get_projects': return args.id ? projects.find((project) => project.id === args.id) ?? null : projects
    case 'get_experience': return args.id ? experiences.find((item) => item.id === args.id) ?? null : experiences
  }
}
