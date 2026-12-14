import assert from 'node:assert/strict'
import test from 'node:test'
import * as contact from '../src/contact.js'

const message = { name: 'Test', email: 'visitor@example.test', message: 'Hello', _gotcha: '' }

test('contact confirms only a successful Formspree acceptance', async () => {
  assert.equal(typeof contact.sendMessage, 'function')
  const result = await contact.sendMessage(message, async (url, request) => {
    assert.equal(url, 'https://formspree.io/f/mwpolgbl')
    assert.equal(request.method, 'POST')
    assert.equal(request.headers.Accept, 'application/json')
    assert.deepEqual(Object.fromEntries(request.body), message)
    return Response.json({ ok: true })
  })
  assert.equal(result, true)
})

test('HTTP, rejected, invalid, and network responses preserve eligibility to retry', async () => {
  assert.equal(typeof contact.sendMessage, 'function')
  const responses = [
    () => Response.json({ ok: true }, { status: 500 }),
    () => Response.json({ ok: false }),
    () => new Response('Not JSON'),
    () => { throw new TypeError('Network unavailable') },
  ]
  for (const respond of responses) {
    assert.equal(await contact.sendMessage(message, respond), false)
  }
})
