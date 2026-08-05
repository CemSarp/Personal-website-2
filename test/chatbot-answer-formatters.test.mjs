import assert from 'node:assert/strict'
import test from 'node:test'

import { buildProjectAnswer } from '../src/chatbot/answerFormatters.js'

test('includes content highlights in a project answer', () => {
  const answer = buildProjectAnswer([
    {
      answer: 'Portfolio Admin: A Git-backed editor.',
      tags: ['React'],
      highlights: ['Publishes projects without source edits.'],
    },
  ])

  assert.match(answer, /Publishes projects without source edits\./)
})
