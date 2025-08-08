import React, { useState } from 'react'
import { Box, Paper, Tabs, Tab, TextField, Button, Typography, Stack } from '@mui/material'
import api from '../api'
import { useAuth } from '../auth'

export default function Login() {
  const { login } = useAuth()
  const [tab, setTab] = useState(0)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (tab === 0) {
        const res = await api.post('/auth/login', { email, password })
        login(res.data)
      } else {
        const res = await api.post('/auth/register', { name, email, password })
        login(res.data)
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box display="flex" alignItems="center" justifyContent="center" minHeight="70vh">
      <Paper elevation={1} sx={{ width: 420, p: 3 }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Welcome to Splitwise</Typography>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Login" />
          <Tab label="Sign Up" />
        </Tabs>
        <Box component="form" onSubmit={onSubmit}>
          <Stack spacing={2}>
            {tab === 1 && (
              <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth />
            )}
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth />
            <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth />
            {error && <Typography color="error" variant="body2">{error}</Typography>}
            <Button type="submit" variant="contained" disabled={loading}>{loading ? 'Please wait...' : (tab === 0 ? 'Login' : 'Create Account')}</Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  )
}
