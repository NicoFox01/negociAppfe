import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Select, MenuItem, FormControl, InputLabel, IconButton, Backdrop, CircularProgress } from '@mui/material'
import { Plus, Eye, Trash, Check, X } from '@phosphor-icons/react'
import Swal from 'sweetalert2'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const SupplyRequests = () => {
  const { user } = useAuth()
  const isCompany = user?.role === 'COMPANY'

  const [requests, setRequests] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [openDetail, setOpenDetail] = useState(false)
  const [openCreate, setOpenCreate] = useState(false)
  const [selected, setSelected] = useState(null)
  const [loadingAction, setLoadingAction] = useState(false)
  const [form, setForm] = useState({ items: [{ product_id: '', quantity: '' }] })
  const [openReject, setOpenReject] = useState(false)
  const [rejectTarget, setRejectTarget] = useState(null)

  useEffect(() => { fetchRequests(); fetchProducts() }, [])

  const fetchRequests = async () => {
    try {
      const response = await api.get('/request/')
      setRequests(response.data || [])
    } catch (error) {
      console.error('Error fetching requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    try {
      const res = await api.get('/products/')
      setProducts(res.data || [])
    } catch (error) {
      console.error('Error fetching products:', error)
    }
  }

  const getStatusColor = (status) => {
    const map = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'error', CANCELED: 'default' }
    return map[status] || 'default'
  }

  const translateStatus = (status) => {
    const map = { PENDING: 'Pendiente', APPROVED: 'Aprobado', REJECTED: 'Rechazado', CANCELED: 'Cancelado' }
    return map[status] || status
  }

  const handleCreate = async () => {
    setLoadingAction(true)
    try {
      const payload = {
        items: form.items.map(i => ({ product_id: i.product_id, quantity: parseFloat(i.quantity) })),
      }
      await api.post('/request/', payload)
      setOpenCreate(false)
      setForm({ items: [{ product_id: '', quantity: '' }] })
      fetchRequests()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al crear solicitud')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleConfirm = async (requestId) => {
    setLoadingAction(true)
    try {
      await api.patch(`/request/${requestId}/APPROVED`)
      const ordersRes = await api.post('/orders/generate', [requestId])
      const count = ordersRes.data?.length || 0
      setOpenDetail(false)
      fetchRequests()
      Swal.fire({
        icon: 'success',
        title: count === 1
          ? 'Se creó 1 orden de compra en borrador'
          : `Se crearon ${count} órdenes de compra en borrador`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
      })
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al confirmar solicitud')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleChangeStatus = async (requestId, status) => {
    setLoadingAction(true)
    try {
      await api.patch(`/request/${requestId}/${status}`)
      fetchRequests()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al actualizar estado')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    setLoadingAction(true)
    try {
      await api.patch(`/request/${rejectTarget.id}/REJECTED`)
      setOpenReject(false)
      setRejectTarget(null)
      setOpenDetail(false)
      fetchRequests()
      Swal.fire({
        icon: 'success',
        title: 'Solicitud rechazada correctamente',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      })
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al rechazar solicitud')
    } finally {
      setLoadingAction(false)
    }
  }

  const addItem = () => setForm({ ...form, items: [...form.items, { product_id: '', quantity: '' }] })

  const removeItem = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })

  const updateItem = (idx, field, value) => {
    const newItems = [...form.items]
    newItems[idx][field] = value
    setForm({ ...form, items: newItems })
  }

  const getProductUnit = (id) => {
    const p = products.find(p => p.id === id)
    return p?.unit || ''
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Solicitudes de Insumos</Typography>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpenCreate(true)}>Nueva Solicitud</Button>
      </Box>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>N° Solicitud</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Solicitante</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Items</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Fecha</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }} align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.map((r) => (
              <TableRow key={r.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                <TableCell sx={{ py: 0.8 }}>#{r.id?.slice(0, 8)}</TableCell>
                <TableCell sx={{ py: 0.8 }}>{r.user_full_name || r.user_name || '-'}</TableCell>
                <TableCell sx={{ py: 0.8 }}>{r.items?.length || 0} productos</TableCell>
                <TableCell sx={{ py: 0.8 }}><Chip label={translateStatus(r.status)} color={getStatusColor(r.status)} size="small" /></TableCell>
                <TableCell sx={{ py: 0.8 }}>{new Date(r.created_at).toLocaleDateString()}</TableCell>
                <TableCell sx={{ py: 0.8 }} align="center">
                  <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                    <Button size="small" endIcon={<Eye size={14} />} onClick={() => { setSelected(r); setOpenDetail(true) }} sx={{ fontSize: 12 }}>Ver detalle</Button>
                    {r.status === 'PENDING' && (
                      <Button size="small" color="error" variant="outlined" sx={{ fontSize: 11, minWidth: 70 }}
                        onClick={() => { if (window.confirm('¿Cancelar solicitud?')) handleChangeStatus(r.id, 'CANCELED') }}
                        startIcon={<X size={14} />}>Cancelar</Button>
                    )}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            {requests.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No hay solicitudes</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openDetail} onClose={() => setOpenDetail(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              Solicitud #{selected?.id?.slice(0, 8)}
              <Chip label={translateStatus(selected?.status)} color={getStatusColor(selected?.status)} size="small" sx={{ ml: 1 }} />
            </Box>
            <IconButton onClick={() => setOpenDetail(false)} size="small">
              <X size={20} />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1 }}>
              <Typography><strong>Solicitante:</strong> {selected.user_full_name || selected.user_name || '-'}</Typography>
              <Typography><strong>Estado:</strong> {translateStatus(selected.status)}</Typography>

              <Typography variant="subtitle2" sx={{ mt: 1 }}>Productos</Typography>
              {selected.items?.map((item, idx) => (
                <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#f5f5f5', p: 1, borderRadius: 1 }}>
                  <Typography>{item.product?.name || 'Producto'}</Typography>
                  <Typography>{item.quantity} {item.product?.unit || 'u'}</Typography>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {isCompany && selected?.status === 'PENDING' && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button color="error" variant="outlined" size="small"
                onClick={() => { setRejectTarget(selected); setOpenReject(true) }}>
                Rechazar
              </Button>
              <Button color="success" variant="contained" size="small" startIcon={<Check size={16} />}
                onClick={() => handleConfirm(selected.id)}>
                Confirmar
              </Button>
            </Box>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={openReject} onClose={() => { setOpenReject(false); setRejectTarget(null) }} maxWidth="xs" fullWidth>
        <DialogTitle>Rechazar Solicitud</DialogTitle>
        <DialogContent>
          <Typography>¿Estás seguro de que deseas rechazar esta solicitud?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpenReject(false); setRejectTarget(null) }}>Volver</Button>
          <Button variant="contained" color="error" onClick={handleReject} disabled={loadingAction}>Rechazar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Solicitud de Insumos</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <Typography variant="subtitle2">Productos</Typography>
            {form.items.map((item, idx) => (
              <Box key={idx} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <FormControl sx={{ flex: 1 }}>
                  <InputLabel>Producto</InputLabel>
                  <Select value={item.product_id} label="Producto" onChange={(e) => updateItem(idx, 'product_id', e.target.value)} size="small">
                    {products.map(p => <MenuItem key={p.id} value={p.id}>{p.name} ({p.unit})</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Cantidad" type="number" size="small" sx={{ width: 120 }} value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} />
                {getProductUnit(item.product_id) && (
                  <Typography variant="body2" color="text.secondary" sx={{ width: 30 }}>{getProductUnit(item.product_id)}</Typography>
                )}
                {form.items.length > 1 && (
                  <IconButton size="small" color="error" onClick={() => removeItem(idx)}><Trash size={18} /></IconButton>
                )}
              </Box>
            ))}
            <Button size="small" startIcon={<Plus size={16} />} onClick={addItem}>Agregar Producto</Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpenCreate(false); setForm({ items: [{ product_id: '', quantity: '' }] }) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate} disabled={form.items.some(i => !i.product_id || !i.quantity)}>Crear</Button>
        </DialogActions>
      </Dialog>

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default SupplyRequests
