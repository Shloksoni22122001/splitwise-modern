import React, { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Box, Paper, Typography, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Stack, Checkbox, FormGroup, FormControlLabel, Divider } from '@mui/material'
import api from '../api'

export default function Group() {
  const { id } = useParams()
  const [group, setGroup] = useState(null)
  const [members, setMembers] = useState([])
  const [expenses, setExpenses] = useState([])
  const [balances, setBalances] = useState([])
  const [loading, setLoading] = useState(true)

  const [openExpense, setOpenExpense] = useState(false)
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [selected, setSelected] = useState([])
  const [savingExpense, setSavingExpense] = useState(false)
  const [expenseError, setExpenseError] = useState('')

  const [openMember, setOpenMember] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [addingMember, setAddingMember] = useState(false)
  const [memberError, setMemberError] = useState('')

  const memberMap = useMemo(() => Object.fromEntries(members.map(m => [m.id, m])), [members])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [gRes, eRes, bRes] = await Promise.all([
        api.get(`/groups/${id}`),
        api.get('/expenses', { params: { groupId: id } }),
        api.get(`/groups/${id}/balances`)
      ])
      setGroup(gRes.data)
      setMembers(gRes.data.members || [])
      setExpenses(eRes.data || [])
      setBalances(bRes.data || [])
      setSelected(gRes.data.members?.map(m => m.id) || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [id])

  const toggleSelected = (uid) => {
    setSelected(prev => prev.includes(uid) ? prev.filter(x => x !== uid) : [...prev, uid])
  }

  const createExpense = async () => {
    setSavingExpense(true)
    setExpenseError('')
    try {
      const participants = selected.length ? selected : members.map(m => m.id)
      await api.post('/expenses', { groupId: Number(id), description: desc, amount: Number(amount), participants })
      setOpenExpense(false)
      setDesc('')
      setAmount('')
      await loadAll()
    } catch (err) {
      setExpenseError(err?.response?.data?.error || 'Failed to add expense')
    } finally {
      setSavingExpense(false)
    }
  }

  const addMember = async () => {
    setAddingMember(true)
    setMemberError('')
    try {
      await api.post(`/groups/${id}/members`, { email: inviteEmail })
      setInviteEmail('')
      setOpenMember(false)
      await loadAll()
    } catch (err) {
      setMemberError(err?.response?.data?.error || 'Failed to add member')
    } finally {
      setAddingMember(false)
    }
  }

  if (loading) return <Typography>Loading...</Typography>
  if (!group) return <Typography>Group not found</Typography>

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={700}>{group.name}</Typography>
        <Box display="flex" gap={1}>
          <Button variant="outlined" onClick={() => setOpenMember(true)}>Add Member</Button>
          <Button variant="contained" onClick={() => setOpenExpense(true)}>Add Expense</Button>
        </Box>
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>Members</Typography>
            <Stack spacing={1}>
              {members.map(m => (
                <Box key={m.id} display="flex" justifyContent="space-between">
                  <Typography>{m.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{m.email}</Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>Balances</Typography>
            <Stack spacing={1}>
              {balances.map(b => (
                <Box key={b.user.id} display="flex" justifyContent="space-between">
                  <Typography>{b.user.name}</Typography>
                  <Typography sx={{ color: b.balance >= 0 ? 'success.main' : 'error.main' }}>
                    {b.balance >= 0 ? '+' : ''}{b.balance.toFixed(2)}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} gutterBottom>Expenses</Typography>
            <Stack spacing={1}>
              {expenses.length === 0 && <Typography color="text.secondary">No expenses yet.</Typography>}
              {expenses.map(e => (
                <Box key={e.id}>
                  <Typography fontWeight={600}>{e.description}</Typography>
                  <Typography variant="body2" color="text.secondary">Amount: {Number(e.amount).toFixed(2)}</Typography>
                  {Array.isArray(e.ExpenseSplits) && e.ExpenseSplits.length > 0 && (
                    <>
                      <Typography variant="caption" color="text.secondary">Splits:</Typography>
                      <Stack pl={1}>
                        {e.ExpenseSplits.map(s => (
                          <Typography key={s.id} variant="caption">
                            {memberMap[s.user_id]?.name || s.user_id}: {Number(s.amount).toFixed(2)}
                          </Typography>
                        ))}
                      </Stack>
                    </>
                  )}
                  <Divider sx={{ my: 1 }} />
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Add Expense */}
      <Dialog open={openExpense} onClose={() => setOpenExpense(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Expense</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} required fullWidth />
            <TextField label="Amount" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required fullWidth />
            <Typography variant="subtitle2">Split among:</Typography>
            <FormGroup>
              {members.map(m => (
                <FormControlLabel key={m.id} control={<Checkbox checked={selected.includes(m.id)} onChange={() => toggleSelected(m.id)} />} label={`${m.name} (${m.email})`} />
              ))}
            </FormGroup>
            {expenseError && <Typography color="error" variant="body2">{expenseError}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenExpense(false)}>Cancel</Button>
          <Button variant="contained" disabled={savingExpense || !desc || !amount} onClick={createExpense}>{savingExpense ? 'Adding...' : 'Add Expense'}</Button>
        </DialogActions>
      </Dialog>

      {/* Add Member */}
      <Dialog open={openMember} onClose={() => setOpenMember(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Member</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} fullWidth required />
            {memberError && <Typography color="error" variant="body2">{memberError}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenMember(false)}>Cancel</Button>
          <Button variant="contained" disabled={addingMember || !inviteEmail} onClick={addMember}>{addingMember ? 'Adding...' : 'Add'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
