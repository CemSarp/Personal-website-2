import assert from 'node:assert/strict'
import test from 'node:test'

import { validateContent } from '../scripts/content-validator.mjs'

const project = {
  id: 'project-one',
  title: 'Project One',
  date: '2025-06-01',
  category: 'Full Stack',
  accentColor: '#22d3ee',
  emoji: '💻',
  summary: 'A concise project summary.',
  highlights: ['Built the first feature.'],
  tags: ['React'],
  links: [{ label: 'Repository', url: 'https://github.com/CemSarp/project-one' }],
}

const experience = {
  id: 'experience-one',
  title: 'Software Intern',
  company: 'Example Co',
  type: 'Internship',
  startDate: '2025-06-01',
  endDate: '2025-07-01',
  location: 'Istanbul, Turkey',
  accentColor: '#4ade80',
  emoji: '💼',
  summary: 'Supported an engineering team.',
  highlights: ['Shipped a useful improvement.'],
  tags: ['JavaScript'],
}

test('accepts complete project and experience entries', () => {
  assert.deepEqual(validateContent({ projects: [project], experiences: [experience] }), [])
})

test('rejects malformed project fields', () => {
  const errors = validateContent({
    projects: [{ ...project, accentColor: 'cyan', links: [{ label: 'Repository', url: 'javascript:alert(1)' }] }],
    experiences: [experience],
  })

  assert.ok(errors.some((error) => error.includes('accentColor')))
  assert.ok(errors.some((error) => error.includes('links[0].url')))
})

test('rejects an experience without highlights', () => {
  const errors = validateContent({
    projects: [project],
    experiences: [{ ...experience, highlights: [] }],
  })

  assert.ok(errors.some((error) => error.includes('highlights')))
})
