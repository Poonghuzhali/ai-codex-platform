import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login as loginApi, register as registerApi, getProfile } from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (token && !user) {
      fetchProfile()
    }
  }, [])

  const fetchProfile = async () => {
    try {
      const res = await getProfile()
      const userData = res.data.user || res.data
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
    } catch {
      logout()
    }
  }

  const login = useCallback(async (data) => {
    setLoading(true)
    try {
      const res = await loginApi(data)
      const { tokens, user: userData } = res.data
      const accessToken = tokens?.access || res.data.token
      setToken(accessToken)
      setUser(userData)
      localStorage.setItem('token', accessToken)
      localStorage.setItem('user', JSON.stringify(userData))
      return res.data
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (data) => {
    setLoading(true)
    try {
      const res = await registerApi(data)
      const { tokens, user: userData } = res.data
      const accessToken = tokens?.access || res.data.token
      setToken(accessToken)
      setUser(userData)
      localStorage.setItem('token', accessToken)
      localStorage.setItem('user', JSON.stringify(userData))
      return res.data
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }, [])

  const updateUser = useCallback((userData) => {
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
