import { beginOAuth } from './oauth.js'

const appOrigin = 'https://cemsarptakim.com'

export default {
  fetch(request) {
    if (request.method !== 'GET') return new Response('Method not allowed.', { status: 405 })

    const clientId = process.env.GITHUB_OAUTH_CLIENT_ID
    if (!clientId) return new Response('GitHub OAuth is not configured.', { status: 500 })

    return beginOAuth({
      clientId,
      appOrigin,
      callbackUrl: `${appOrigin}/api/callback`,
      allowedLogin: 'CemSarp',
    })
  },
}
