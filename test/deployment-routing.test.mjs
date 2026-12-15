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

test('Vercel enforces a same-origin resource policy and the browser hardening headers', () => {
  const headers = Object.fromEntries(config.headers.slice(0, 2).flatMap((rule) => rule.headers)
    .map(({ key, value }) => [key.toLowerCase(), value]))
  const policy = headers['content-security-policy']
  assert.match(policy, /script-src 'self'/)
  assert.match(policy, /style-src 'self'/)
  assert.match(policy, /frame-ancestors 'none'/)
  assert.match(policy, /connect-src 'self' https:\/\/formspree\.io/)
  assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/)
  assert.equal(headers['x-frame-options'], 'DENY')
  assert.equal(headers['x-content-type-options'], 'nosniff')
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin')
  assert.equal(headers['permissions-policy'], 'camera=(), microphone=(), geolocation=()')
})

test('allows local model assets only in the dedicated worker', () => {
  const [, site, worker] = config.headers
  const sitePolicy = site.headers.find(({ key }) => key === 'Content-Security-Policy').value
  const workerPolicy = worker.headers.find(({ key }) => key === 'Content-Security-Policy').value
  assert.match(sitePolicy, /worker-src 'self'/)
  assert.doesNotMatch(sitePolicy, /wasm-unsafe-eval|huggingface|githubusercontent/)
  const previewMatch = new RegExp(`^${site.source}$`)
  assert.ok(previewMatch.test('/'))
  assert.ok(previewMatch.test('/contact'))
  assert.ok(!previewMatch.test('/assets/portfolio-model-worker-example.js'))
  assert.equal(worker.source, '/assets/portfolio-model-worker-:hash.js')
  assert.match(workerPolicy, /'wasm-unsafe-eval'/)
  assert.match(workerPolicy, /connect-src 'self';/)
  assert.doesNotMatch(workerPolicy, /https?:/)
  assert.equal(config.functions['api/portfolio-tools.js'].includeFiles, 'src/content/**/*.json')
})

test('public routing and crawler discovery use the same published URLs', async () => {
  const { siteOrigin, sitePages } = await import('../src/content/sitePages.js')
  assert.deepEqual(Object.keys(sitePages).sort(), ['/', ...rewrites].sort())
  for (const { source, destination } of config.rewrites) {
    assert.equal(destination, `/_pages${source}.html`)
  }
  assert.equal(new Set(Object.values(sitePages).map(({ description }) => description)).size, 5)
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
  assert.match(robots, /Sitemap: https:\/\/cemsarptakim\.com\/sitemap\.xml/)
  assert.equal(robots.includes(`Sitemap: ${siteOrigin}/sitemap.xml`), true)
  assert.doesNotMatch(robots, /^Disallow:\s*\/(?:assets\/?\s*$|\s*$)/m)
})
