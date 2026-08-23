import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Grid, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Card, CardContent, IconButton, CircularProgress, Backdrop } from '@mui/material'
import { Plus, Storefront, Pencil, Trash, X } from '@phosphor-icons/react'
import api from '../services/api'
import ConfirmDialog from '../components/common/ConfirmDialog'

const SalesChannels = () => {
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [openForm, setOpenForm] = useState(false)
  const [openDetails, setOpenDetails] = useState(false)
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selectedChannel, setSelectedChannel] = useState(null)
  const [form, setForm] = useState({ name: '', commission_rate: '' })
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => { fetchChannels() }, [])

  const fetchChannels = async () => {
    try {
      const response = await api.get('/sales/channels')
      setChannels(response.data || [])
    } catch (error) {
      console.error('Error fetching channels:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoadingAction(true)
    try {
      const payload = {
        name: form.name,
        commission_rate: form.commission_rate ? parseFloat(form.commission_rate) / 100 : 0
      }
      if (editing) {
        await api.patch(`/sales/channels/${editing.id}`, payload)
      } else {
        await api.post('/sales/channels', payload)
      }
      setOpenForm(false)
      setEditing(null)
      setForm({ name: '', commission_rate: '' })
      fetchChannels()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/sales/channels/${selectedChannel?.id}`)
      setOpenConfirmDelete(false)
      setOpenDetails(false)
      fetchChannels()
    } catch (error) {
      alert('Error al eliminar')
    }
  }

  const openEditModal = (channel) => {
    setEditing(channel)
    setForm({ 
      name: channel.name, 
      commission_rate: channel.commission_rate ? channel.commission_rate * 100 : ''
    })
    setOpenDetails(false)
    setOpenForm(true)
  }

  const getCommissionDisplay = (rate) => {
    if (!rate || rate === 0) return '0%'
    return `${rate * 100}%`
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Canales de Venta</Typography>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpenForm(true)}>Nuevo Canal</Button>
      </Box>

      <Grid container spacing={2}>
        {channels.map((c) => (
          <Grid item xs={6} sm={4} md={3} key={c.id}>
            <Card 
              sx={{ cursor: 'pointer', height: '100%', '&:hover': { boxShadow: 4 } }}
              onClick={() => { setSelectedChannel(c); setOpenDetails(true) }}
            >
              <CardContent sx={{ py: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Storefront size={20} color="#2fb7b3" />
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>{c.name}</Typography>
                </Box>
                <Typography variant="body2" sx={{ mt: 1, color: '#f28c28', fontWeight: 600 }}>
                  {getCommissionDisplay(c.commission_rate)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {channels.length === 0 && (
          <Grid item xs={12}><Typography align="center" sx={{ py: 4 }}>No hay canales de venta</Typography></Grid>
        )}
      </Grid>

      {/* Modal Form */}
      <Dialog open={openForm} onClose={() => { setOpenForm(false); setEditing(null); setForm({ name: '', commission_rate: '' }) }} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Editar Canal' : 'Nuevo Canal'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} margin="normal" />
          <TextField
            fullWidth
            label="Tasa de Comisión (%)"
            type="number"
            value={form.commission_rate}
            onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
            margin="normal"
            helperText="Porcentaje de comisión por venta (ej: 30 para 30%)"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpenForm(false); setEditing(null) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={loadingAction}>{editing ? 'Guardar' : 'Crear'}</Button>
        </DialogActions>
      </Dialog>

      {/* Modal Details */}
      <Dialog open={openDetails} onClose={() => setOpenDetails(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {selectedChannel?.name}
          <IconButton onClick={() => setOpenDetails(false)} size="small">
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Comisión: <strong>{getCommissionDisplay(selectedChannel?.commission_rate)}</strong>
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
            <Button 
              variant="outlined" 
              startIcon={<Pencil size={18} />}
              onClick={() => openEditModal(selectedChannel)}
              fullWidth
            >
              Editar
            </Button>
            <Button 
              variant="outlined" 
              color="error"
              startIcon={<Trash size={18} />}
              onClick={() => setOpenConfirmDelete(true)}
              fullWidth
            >
              Eliminar
            </Button>
          </Box>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={openConfirmDelete}
        onClose={() => setOpenConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Eliminar Canal de Venta"
        message={`¿Estás seguro de que deseas eliminar el canal "${selectedChannel?.name}"? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        type="danger"
      />

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default SalesChannels