import { randomBytes } from 'node:crypto'

const STATE_COOKIE = 'portfolio_admin_oauth_state'

function cookieValue(request, name) {
  return request.headers
    .get('cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
}

function stateCookie(value, maxAge = 600) {
  return `${STATE_COOKIE}=${value}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`
}

function errorResponse(status, message) {
  return new Response(message, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      'Set-Cookie': stateCookie('', 0),
    },
  })
}

export function beginOAuth(config, createState = () => randomBytes(32).toString('hex')) {
  const state = createState()
  const url = new URL('https://github.com/login/oauth/authorize')
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    scope: 'read:user public_repo',
    state,
  }).toString()

  return new Response(null, {
    status: 302,
    headers: {
      'Cache-Control': 'no-store',
      Location: url.toString(),
      'Set-Cookie': stateCookie(state),
    },
  })
}

function callbackHtml(appOrigin, token) {
  const message = `authorization:github:success:${JSON.stringify({ token, provider: 'github' })}`
  const safeOrigin = JSON.stringify(appOrigin).replace(/</g, '\\u003c')
  const safeMessage = JSON.stringify(message).replace(/</g, '\\u003c')

  return `<!doctype html><meta charset="utf-8"><title>Authorizing…</title><script>
const origin = ${safeOrigin};
const message = ${safeMessage};
window.addEventListener('message', (event) => {
  if (event.origin !== origin || event.data !== 'authorizing:github') return;
  window.opener?.postMessage(message, origin);
  window.close();
}, { once: true });
window.opener?.postMessage('authorizing:github', origin);
</script>`
}

export async function completeOAuth(request, config, fetchImpl = fetch) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')

  if (!code || !state || state !== cookieValue(request, STATE_COOKIE)) {
    return errorResponse(400, 'Invalid OAuth state.')
  }

  try {
    const tokenResponse = await fetchImpl('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.callbackUrl,
      }),
    })
    const tokenData = await tokenResponse.json()

    if (!tokenResponse.ok || !tokenData.access_token) {
      return errorResponse(502, 'GitHub authorization failed.')
    }

    const userResponse = await fetchImpl('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${tokenData.access_token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    })
    const user = await userResponse.json()

    if (!userResponse.ok || user.login !== config.allowedLogin) {
      return errorResponse(403, 'This GitHub account is not allowed to edit the portfolio.')
    }

    return new Response(callbackHtml(config.appOrigin, tokenData.access_token), {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'",
        'Content-Type': 'text/html; charset=utf-8',
        'Referrer-Policy': 'no-referrer',
        'Set-Cookie': stateCookie('', 0),
      },
    })
  } catch {
    return errorResponse(502, 'GitHub authorization failed.')
  }
}
