export const FORM_ENDPOINT = 'https://formspree.io/f/mwpolgbl'

export async function sendMessage(fields, request = fetch) {
  const body = new FormData()
  Object.entries(fields).forEach(([name, value]) => body.set(name, value.trim()))

  try {
    const response = await request(FORM_ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
    })

    return response.ok && (await response.json()).ok === true
  } catch {
    return false
  }
}
