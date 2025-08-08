import React, { useEffect, useState } from 'react'
import { Box, Grid, Paper, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Stack } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import api from '../api'

export default function Dashboard() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [emails, setEmails] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/groups')
      setGroups(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const createGroup = async () => {
    setSaving(true)
    setError('')
    try {
      const memberEmails = emails.split(',').map(e => e.trim()).filter(Boolean)
      await api.post('/groups', { name, memberEmails })
      setOpen(false)
      setName('')
      setEmails('')
      await load()
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to create group')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={700}>Your Groups</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>New Group</Button>
      </Box>

      {loading ? (
        <Typography>Loading...</Typography>
      ) : groups.length === 0 ? (
        <Paper sx={{ p: 3 }}>
          <Typography>No groups yet. Create your first group.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {groups.map(g => (
            <Grid item xs={12} sm={6} md={4} key={g.id}>
              <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }} elevation={1}>
                <Typography variant="h6" fontWeight={700}>{g.name}</Typography>
                <Typography variant="body2" color="text.secondary">Group ID: {g.id}</Typography>
                <Box flexGrow={1} />
                <Button component={RouterLink} to={`/groups/${g.id}`} variant="outlined">Open</Button>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Group</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Group Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth required />
            <TextField label="Invite by Email (comma-separated)" value={emails} onChange={(e) => setEmails(e.target.value)} fullWidth />
            {error && <Typography color="error" variant="body2">{error}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={createGroup} disabled={saving || !name}>{saving ? 'Creating...' : 'Create'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
