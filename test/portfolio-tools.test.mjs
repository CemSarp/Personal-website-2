import assert from 'node:assert/strict'
import test from 'node:test'
import handler from '../api/portfolio-tools.js'

const url = 'https://example.test/api/portfolio-tools'
const run = (body, headers = { 'Content-Type': 'application/json' }) =>
  handler.fetch(new Request(url, { method: 'POST', body, headers }))
const call = (name, args = {}) => run(JSON.stringify({ name, arguments: args }))

test('publishes schemas and executes read-only calls against site content', async () => {
  const listing = await handler.fetch(new Request(url))
  assert.equal(listing.status, 200)
  const { tools } = await listing.json()
  assert.deepEqual(tools.map(({ function: { name } }) => name), ['get_education', 'get_projects', 'get_experience', 'get_contact'])

  const education = await call('get_education')
  assert.equal(education.status, 200)
  assert.equal((await education.json()).result.masters.university, 'University of Edinburgh')

  const project = await call('get_projects', { id: 'semeval-task-5' })
  assert.equal(project.status, 200)
  assert.equal((await project.json()).result.title, 'SemEval Task 5')

  const experience = await call('get_experience', { id: 'aselsan-image-processing' })
  assert.equal(experience.status, 200)
  assert.match((await experience.json()).result.highlights.join(' '), /15%/)

  const contact = await call('get_contact')
  const { result } = await contact.json()
  assert.equal(result.contact, '/contact')
  assert.equal(result.cv, '/Cem-Sarp-Takim-CV.pdf')
  assert.ok(!('email' in result) && !('phone' in result))
})

test('rejects malformed requests, unknown tools and asset paths', async () => {
  assert.equal((await handler.fetch(new Request(url, { method: 'DELETE' }))).status, 405)
  assert.equal((await run('{}', {})).status, 415)
  assert.equal((await run('{ malformed')).status, 400)
  assert.equal((await run(' '.repeat(4097))).status, 413)
  assert.equal((await call('administrator')).status, 400)
  assert.equal((await call('get_projects', { url: 'https://example.test' })).status, 400)
  assert.equal((await call('get_projects', { id: 'no-such-project' })).status, 404)
})
