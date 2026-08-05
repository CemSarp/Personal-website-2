import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('redirects /admin to the trailing-slash CMS URL', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)))

  assert.deepEqual(config.redirects, [
    { source: '/admin', destination: '/admin/', permanent: false },
  ])
})
