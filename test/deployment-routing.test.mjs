import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)))
const rewrites = config.rewrites.map(({ source }) => source)

test('Vercel rewrites only the four client-side routes', () => {
  assert.deepEqual(rewrites, ['/about', '/projects', '/experience', '/contact'])
  assert.ok(existsSync(new URL('../public/404.html', import.meta.url)))
})

test('the old admin and its OAuth functions have been retired', () => {
  for (const path of ['public/admin/index.html', 'public/admin/config.yml', 'api/auth.js', 'api/callback.js', 'api/oauth.js']) {
    assert.ok(!existsSync(new URL(`../${path}`, import.meta.url)), path)
  }
})

test('the legacy CV URL redirects to the single public copy', () => {
  assert.ok(config.redirects.some(({ source, destination, permanent }) =>
    source === '/Cem-Sarp-Takim.pdf' && destination === '/Cem-Sarp-Takim-CV.pdf' && permanent))
  assert.ok(existsSync(new URL('../public/Cem-Sarp-Takim-CV.pdf', import.meta.url)))
  assert.ok(!existsSync(new URL('../public/Cem-Sarp-Takim.pdf', import.meta.url)))
})
