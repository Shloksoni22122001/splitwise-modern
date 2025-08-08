import React from 'react'
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { AppBar, Toolbar, Typography, Button, Box, Container } from '@mui/material'
import { useAuth } from './auth'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Group from './pages/Group'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? children : <Navigate to="/login" replace />
}

function TopBar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  return (
    <AppBar position="sticky" elevation={0} sx={{ background: 'white', color: 'black', borderBottom: '1px solid #eee' }}>
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
          <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>Splitwise</Link>
        </Typography>
        {user ? (
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="body2" color="text.secondary">{user.name}</Typography>
            <Button variant="contained" color="primary" onClick={() => navigate('/')}>Dashboard</Button>
            <Button variant="outlined" color="inherit" onClick={logout}>Logout</Button>
          </Box>
        ) : (
          <Button variant="contained" onClick={() => navigate('/login')}>Login</Button>
        )}
      </Toolbar>
    </AppBar>
  )
}

export default function App() {
  return (
    <Box>
      <TopBar />
      <Container sx={{ py: 3 }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/groups/:id" element={<ProtectedRoute><Group /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Container>
    </Box>
  )
}
