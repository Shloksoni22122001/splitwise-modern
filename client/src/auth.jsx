import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { setAuthToken } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('token') || '')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setAuthToken(token)
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    api.get('/users/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        setUser(null)
        setToken('')
        localStorage.removeItem('token')
      })
      .finally(() => setLoading(false))
  }, [token])

  const value = useMemo(() => ({
    user,
    token,
    loading,
    login: ({ token, user }) => {
      localStorage.setItem('token', token)
      setToken(token)
      setUser(user)
      navigate('/')
    },
    logout: () => {
      localStorage.removeItem('token')
      setToken('')
      setUser(null)
      navigate('/login')
    }
  }), [user, token, loading, navigate])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
