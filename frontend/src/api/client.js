async function errorMessage(response) {
  if (response.status === 401) return 'Je bent niet ingelogd. Log in om dit te doen.'
  if (response.status === 403) return 'Je hebt geen rechten voor deze actie (alleen Editor of Admin).'
  if (response.status === 400) {
    try {
      const data = await response.json()
      // Modelvalidatie geeft { errors: { Veld: [...] } }, Identity geeft [{ description }]
      if (data.errors) return Object.values(data.errors).flat().join(' ')
      if (Array.isArray(data)) return data.map((e) => e.description).join(' ')
    } catch {
      // geen JSON-body
    }
    return 'Ongeldige invoer.'
  }
  return `Er ging iets mis (status ${response.status}). Probeer het later opnieuw.`
}

// Haalt bij de API een vers CSRF-token op. De API zet daarbij ook de antiforgery-cookie.
async function getCsrfToken() {
  const response = await fetch('/api/security/csrf', {
    credentials: 'include',
    cache: 'no-store',
  })
  const { token } = await response.json()
  return token
}

export async function apiRequest(path, { body, signal, ...options } = {}) {
  const method = (options.method ?? 'GET').toUpperCase()
  const headers = {}

  if (body !== undefined) headers['Content-Type'] = 'application/json'

  // Bij POST, PUT en DELETE stuurt de client het CSRF-token mee in een header
  if (method !== 'GET') headers['X-CSRF-TOKEN'] = await getCsrfToken()

  const response = await fetch(`/api${path}`, {
    ...options,
    method,
    credentials: 'include',
    signal,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    const error = new Error(await errorMessage(response))
    error.status = response.status
    throw error
  }

  return response.status === 204 ? null : response.json()
}