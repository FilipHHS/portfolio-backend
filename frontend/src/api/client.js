async function errorMessage(response) {
  if (response.status === 401) return 'Je bent niet ingelogd. Log in om dit te doen.'
  if (response.status === 403) return 'Je hebt geen rechten voor deze actie (alleen Editor of Admin).'
  if (response.status === 400) {
    try {
      const data = await response.json()
      // Modelvalidatie (stap 1b) geeft { errors: { Veld: [...] } }, Identity geeft [{ description }]
      if (data.errors) return Object.values(data.errors).flat().join(' ')
      if (Array.isArray(data)) return data.map((e) => e.description).join(' ')
    } catch {
      // geen JSON-body
    }
    return 'Ongeldige invoer.'
  }
  return `Er ging iets mis (status ${response.status}). Probeer het later opnieuw.`
}

export async function apiRequest(path, { body, signal, ...options } = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    signal,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    const error = new Error(await errorMessage(response))
    error.status = response.status
    throw error
  }

  return response.status === 204 ? null : response.json()
}
