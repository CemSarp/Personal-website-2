import { completeOAuth } from './oauth.js'

const appOrigin = 'https://cemsarptakim.com'

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response('Method not allowed.', { status: 405 })

    const clientId = process.env.GITHUB_OAUTH_CLIENT_ID
    const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET
    if (!clientId || !clientSecret) return new Response('GitHub OAuth is not configured.', { status: 500 })

    return completeOAuth(request, {
      clientId,
      clientSecret,
      appOrigin,
      callbackUrl: `${appOrigin}/api/callback`,
      allowedLogin: 'CemSarp',
    })
  },
}
