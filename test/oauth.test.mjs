import assert from 'node:assert/strict'
import test from 'node:test'

import { beginOAuth, completeOAuth } from '../api/oauth.js'

const config = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  appOrigin: 'https://cemsarptakim.com',
  callbackUrl: 'https://cemsarptakim.com/api/callback',
  allowedLogin: 'CemSarp',
}

test('starts GitHub OAuth with a state cookie', () => {
  const response = beginOAuth(config, () => 'random-state')

  assert.equal(response.status, 302)
  assert.match(response.headers.get('location'), /^https:\/\/github\.com\/login\/oauth\/authorize\?/) 
  assert.match(response.headers.get('location'), /state=random-state/)
  assert.match(response.headers.get('set-cookie'), /portfolio_admin_oauth_state=random-state/)
})

test('rejects a callback with a mismatched state before calling GitHub', async () => {
  let calls = 0
  const response = await completeOAuth(
    new Request('https://cemsarptakim.com/api/callback?code=code&state=wrong', {
      headers: { cookie: 'portfolio_admin_oauth_state=right' },
    }),
    config,
    async () => {
      calls += 1
      throw new Error('GitHub must not be called')
    },
  )

  assert.equal(response.status, 400)
  assert.equal(calls, 0)
})

test('rejects a GitHub account other than the owner', async () => {
  const response = await completeOAuth(
    new Request('https://cemsarptakim.com/api/callback?code=code&state=right', {
      headers: { cookie: 'portfolio_admin_oauth_state=right' },
    }),
    config,
    async (url) => {
      if (url === 'https://github.com/login/oauth/access_token') {
        return Response.json({ access_token: 'access-token' })
      }
      return Response.json({ login: 'other-user' })
    },
  )

  assert.equal(response.status, 403)
})

test('returns a controlled error when GitHub is unavailable', async () => {
  const response = await completeOAuth(
    new Request('https://cemsarptakim.com/api/callback?code=code&state=right', {
      headers: { cookie: 'portfolio_admin_oauth_state=right' },
    }),
    config,
    async () => {
      throw new Error('network unavailable')
    },
  )

  assert.equal(response.status, 502)
})
