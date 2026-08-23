import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Grid, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Card, CardContent, Chip, IconButton, Select, MenuItem, FormControl, InputLabel, CircularProgress } from '@mui/material'
import { Plus, Pencil, Trash, Eye } from '@phosphor-icons/react'
import api from '../services/api'

const Companies = () => {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [openDetails, setOpenDetails] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', contact_email: '', contact_name: '', phone_number: '', plan_type: 'FREE_TRIAL_1_MONTH' })

  useEffect(() => { fetchCompanies() }, [])

  const fetchCompanies = async () => {
    try {
      const response = await api.get('/tenants/')
      setCompanies(response.data)
    } catch (error) {
      console.error('Error fetching companies:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      if (editing) {
        await api.put(`/tenants/${editing.id}`, form)
      } else {
        await api.post('/tenants/', { tenant_data: form })
      }
      setOpen(false)
      setEditing(null)
      setForm({ name: '', contact_email: '', contact_name: '', phone_number: '', plan_type: 'FREE_TRIAL_1_MONTH' })
      fetchCompanies()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    }
  }

  const handleToggleActive = async (id, currentStatus) => {
    try {
      const action = currentStatus ? 'desactivar' : 'activar'
      await api.patch(`/tenants/${action}/${id}`)
      fetchCompanies()
    } catch (error) {
      alert('Error al cambiar estado')
    }
  }

  const filtered = companies.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()))

  const getPlanLabel = (plan) => {
    const map = { FREE_TRIAL_1_MONTH: 'Prueba Gratis', FREE_FOREVER: 'Gratis Forever', PAID_MONTHLY: 'Pago Mensual', PAID_YEARLY: 'Pago Anual' }
    return map[plan] || plan
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TextField size="small" placeholder="Buscar empresa..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 300 }} />
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>Nueva Empresa</Button>
      </Box>

      <Grid container spacing={2}>
        {filtered.map((c) => (
          <Grid item xs={12} sm={6} md={4} key={c.id}>
            <Card sx={{ cursor: 'pointer', '&:hover': { boxShadow: 6 } }} onClick={() => { setSelected(c); setOpenDetails(true) }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Box sx={{ width: 48, height: 48, bgcolor: '#eef2ff', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography variant="h5">🏢</Typography>
                  </Box>
                  <Chip label={c.is_active ? 'Activa' : 'Inactiva'} color={c.is_active ? 'success' : 'default'} size="small" />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>{c.name}</Typography>
                <Typography variant="body2" color="text.secondary">{c.contact_email}</Typography>
                <Chip label={getPlanLabel(c.plan_type)} size="small" sx={{ mt: 1 }} />
              </CardContent>
            </Card>
          </Grid>
        ))}
        {filtered.length === 0 && (
          <Grid item xs={12}><Typography align="center" sx={{ py: 4 }}>No hay empresas</Typography></Grid>
        )}
      </Grid>

      <Dialog open={open} onClose={() => { setOpen(false); setEditing(null); setForm({ name: '', contact_email: '', contact_name: '', phone_number: '', plan_type: 'FREE_TRIAL_1_MONTH' }) }} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Editar Empresa' : 'Nueva Empresa'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Nombre de Empresa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} margin="normal" />
          <TextField fullWidth label="Email de Contacto" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} margin="normal" />
          <TextField fullWidth label="Nombre del Contacto" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} margin="normal" />
          <TextField fullWidth label="Teléfono" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} margin="normal" />
          <FormControl fullWidth margin="normal">
            <InputLabel>Tipo de Plan</InputLabel>
            <Select value={form.plan_type} label="Tipo de Plan" onChange={(e) => setForm({ ...form, plan_type: e.target.value })}>
              <MenuItem value="FREE_TRIAL_1_MONTH">Prueba Gratis (1 Mes)</MenuItem>
              <MenuItem value="FREE_FOREVER">Gratis por siempre</MenuItem>
              <MenuItem value="PAID_MONTHLY">Pago Mensual</MenuItem>
              <MenuItem value="PAID_YEARLY">Pago Anual</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpen(false); setEditing(null) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Guardar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDetails} onClose={() => setOpenDetails(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Detalles de la Empresa</DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Typography><strong>Nombre:</strong> {selected.name}</Typography>
              <Typography><strong>Contacto:</strong> {selected.contact_name}</Typography>
              <Typography><strong>Email:</strong> {selected.contact_email}</Typography>
              <Typography><strong>Teléfono:</strong> {selected.phone_number || '-'}</Typography>
              <Typography><strong>Plan:</strong> {getPlanLabel(selected.plan_type)}</Typography>
              <Typography><strong>Estado:</strong> {selected.is_active ? 'Activa' : 'Inactiva'}</Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
                <Button variant="outlined" onClick={() => { setEditing(selected); setForm(selected); setOpenDetails(false); setOpen(true) }}>Editar</Button>
                <Button variant="outlined" color="error" onClick={() => { handleToggleActive(selected.id, selected.is_active); setOpenDetails(false) }}>
                  {selected.is_active ? 'Desactivar' : 'Activar'}
                </Button>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetails(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Companies