import { useState } from 'react'
import { useNavigate } from 'react-router'
import { register } from '../api/auth.js'
import { useAuth } from '../auth/AuthContext.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [melding, setMelding] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setMelding('')

    try {
      if (mode === 'login') {
        await login({ email, password })
        navigate('/projecten')
      } else {
        await register({ email, password })
        setMelding('Account aangemaakt. Je kunt nu inloggen.')
        setMode('login')
      }
    } catch (error) {
      if (mode === 'login') {
        setMelding(error.status === 401 ? 'Ongeldige inloggegevens.' : 'Inloggen is mislukt. Probeer het later opnieuw.')
      } else {
        setMelding(`Registratie mislukt. ${error.message}`)
      }
    }
  }

  return (
    <section>
      <h2>{mode === 'login' ? 'Inloggen' : 'Registreren'}</h2>

      <form onSubmit={handleSubmit}>
        <p>
          <label htmlFor="email">E-mail</label><br />
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </p>
        <p>
          <label htmlFor="password">Wachtwoord</label><br />
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </p>
        <button type="submit">{mode === 'login' ? 'Inloggen' : 'Registreren'}</button>
      </form>

      <p role="alert">{melding}</p>

      <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMelding('') }}>
        {mode === 'login' ? 'Nog geen account? Registreren' : 'Al een account? Inloggen'}
      </button>
    </section>
  )
}
