import { createContext, useContext, useEffect, useState } from 'react'
import * as authApi from '../api/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  async function refreshUser() {
    try {
      setUser(await authApi.getMe())
    } catch {
      // 401: niemand ingelogd
      setUser(null)
    }
  }

  // Na een paginaverversing vraagt React aan de API wie er ingelogd is (cookie is HttpOnly)
  useEffect(() => {
    refreshUser()
  }, [])

  async function login(gegevens) {
    await authApi.login(gegevens)
    await refreshUser()
  }

  async function logout() {
    await authApi.logout()
    setUser(null)
  }

  const canEdit = user?.roles.some((rol) => rol === 'Editor' || rol === 'Admin') ?? false

  return (
    <AuthContext.Provider value={{ user, canEdit, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
