import assert from 'node:assert/strict'
import test from 'node:test'

import { formatMonthRange, sortNewestFirst } from '../src/content/utils.js'

test('sorts entries by the configured date field newest first', () => {
  const entries = [
    { id: 'older', date: '2024-01-01' },
    { id: 'newer', date: '2025-06-01' },
  ]

  assert.deepEqual(sortNewestFirst(entries, 'date').map((entry) => entry.id), ['newer', 'older'])
})

test('formats finished and current experience periods', () => {
  assert.equal(formatMonthRange('2025-06-01', '2025-07-01'), 'Jun 2025 – Jul 2025')
  assert.equal(formatMonthRange('2025-06-01'), 'Jun 2025 – Present')
})
