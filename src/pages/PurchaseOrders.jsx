import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Select, MenuItem, FormControl, InputLabel, IconButton, Backdrop, CircularProgress } from '@mui/material'
import { Plus, Eye, Trash, Truck } from '@phosphor-icons/react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const STATUS_TRANSITIONS = {
  DRAFT: ['SENT', 'CANCELLED'],
  SENT: ['RECEIVED', 'PARTIALLY_RECEIVED', 'CANCELLED'],
  PARTIALLY_RECEIVED: [],
  RECEIVED: [],
  CANCELLED: [],
}

const PurchaseOrders = () => {
  const { user } = useAuth()
  const isCompany = user?.role === 'COMPANY'

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [openDetail, setOpenDetail] = useState(false)
  const [openCreate, setOpenCreate] = useState(false)
  const [selected, setSelected] = useState(null)
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [detailStatus, setDetailStatus] = useState('')
  const [receiveQtys, setReceiveQtys] = useState({})
  const [detailDate, setDetailDate] = useState('')
  const [detailNotes, setDetailNotes] = useState('')
  const [loadingAction, setLoadingAction] = useState(false)
  const [form, setForm] = useState({ supplier_id: '', expected_delivery_date: '', notes: '', items: [{ product_id: '', quantity: '' }] })
  const [tracking, setTracking] = useState([])

  useEffect(() => { fetchOrders(); fetchSuppliers(); fetchProducts(); fetchTracking() }, [])

  const fetchOrders = async () => {
    try {
      const response = await api.get('/orders/')
      setOrders(response.data || [])
    } catch (error) {
      console.error('Error fetching orders:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSuppliers = async () => {
    try {
      const res = await api.get('/suppliers/')
      setSuppliers(res.data || [])
    } catch (error) {
      console.error('Error fetching suppliers:', error)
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

  const fetchTracking = async () => {
    try {
      const res = await api.get('/orders/tracking')
      setTracking(res.data || [])
    } catch (error) {
      console.error('Error fetching tracking:', error)
    }
  }

  const deliveryLabel = (t) => {
    if (t.overdue_days > 0) return `Vencida hace ${t.overdue_days} día${t.overdue_days === 1 ? '' : 's'}`
    if (t.is_due_today) return 'Entrega HOY'
    if (t.days_until_delivery === 1) return 'Entrega mañana'
    return `Faltan ${t.days_until_delivery} días`
  }

  const deliveryChipSx = (t) => {
    if (t.overdue_days > 0) return { bgcolor: '#fdecea', color: '#c8453a' }
    if (t.is_due_today) return { bgcolor: '#c8453a', color: '#fff' }
    if (t.days_until_delivery <= 2) return { bgcolor: '#fff3cd', color: '#856404' }
    return { bgcolor: '#e7f5f5', color: '#1d7a78' }
  }

  const getStatusColor = (status) => {
    const map = { DRAFT: 'default', SENT: 'warning', RECEIVED: 'success', PARTIALLY_RECEIVED: 'info', CANCELLED: 'error' }
    return map[status] || 'default'
  }

  const translateStatus = (status) => {
    const map = { DRAFT: 'Borrador', SENT: 'Enviada', RECEIVED: 'Recibida', PARTIALLY_RECEIVED: 'Recibida parcialmente', CANCELLED: 'Cancelada' }
    return map[status] || status
  }

  const openDetailModal = (order) => {
    setSelected(order)
    setDetailStatus(order.status)
    setReceiveQtys({})
    setDetailDate(order.expected_delivery_date || '')
    setDetailNotes(order.notes || '')
    setOpenDetail(true)
  }

  const handleSaveStatus = async () => {
    if (!selected || detailStatus === selected.status) {
      setOpenDetail(false)
      return
    }
    setLoadingAction(true)
    try {
      if (detailStatus === 'RECEIVED') {
        const items = selected.items
          .filter(item => (item.quantity - (item.received_quantity || 0)) > 0)
          .map(item => ({ product_id: item.product_id, quantity: item.quantity - (item.received_quantity || 0) }))
        if (items.length > 0) {
          await api.patch(`/orders/${selected.id}/receive`, items)
        }
      } else if (detailStatus === 'PARTIALLY_RECEIVED') {
        const items = Object.entries(receiveQtys)
          .filter(([_, qty]) => parseFloat(qty) > 0)
          .map(([product_id, quantity]) => ({ product_id, quantity: parseFloat(quantity) }))
        if (items.length === 0) return alert('Ingresá al menos un producto')
        await api.patch(`/orders/${selected.id}/receive`, items)
      }
      if (detailStatus !== selected.status) {
        const payload = { status: detailStatus }
        if (selected.status === 'DRAFT' && detailStatus === 'SENT') {
          payload.expected_delivery_date = detailDate || null
          payload.notes = detailNotes || null
        }
        await api.patch(`/orders/${selected.id}`, payload)
      }
      setOpenDetail(false)
      fetchOrders()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al actualizar')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleCreateOrder = async () => {
    setLoadingAction(true)
    try {
      const payload = {
        supplier_id: form.supplier_id,
        expected_delivery_date: form.expected_delivery_date || null,
        notes: form.notes || null,
        items: form.items.map(i => ({ product_id: i.product_id, quantity: parseFloat(i.quantity) })),
      }
      await api.post('/orders/', payload)
      setOpenCreate(false)
      setForm({ supplier_id: '', expected_delivery_date: '', notes: '', items: [{ product_id: '', quantity: '' }] })
      fetchOrders()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al crear orden')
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

  const filteredProducts = products.filter(p => !form.supplier_id || p.supplier_id === form.supplier_id)

  const getProductUnit = (id) => {
    const p = products.find(p => p.id === id)
    return p?.unit || ''
  }

  const needsReceive = detailStatus === 'PARTIALLY_RECEIVED'

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Órdenes de Compra</Typography>
        {isCompany && (
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpenCreate(true)}>Nueva Orden</Button>
        )}
      </Box>

      {tracking.length > 0 && (
        <Paper sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Truck size={20} color="#1d7a78" />
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Seguimiento de entregas ({tracking.length})</Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {tracking.map((t) => {
              const fullOrder = orders.find(o => o.id === t.id)
              return (
                <Box
                  key={t.id}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', py: 0.75, px: 1, borderRadius: 1, bgcolor: '#fafafa', '&:hover': { bgcolor: '#f0f0f0' } }}
                >
                  <Chip label={t.status_display} size="small"
                    color={t.status === 'PARTIALLY_RECEIVED' ? 'info' : t.status === 'SENT' ? 'warning' : 'default'}
                    sx={{ fontWeight: 600, fontSize: 11, height: 22 }}
                  />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>#{t.id?.slice(0, 8)}</Typography>
                  <Typography variant="body2">{t.supplier_name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.received_items}/{t.total_items} ítems completos
                  </Typography>
                  <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      {t.expected_delivery_date ? new Date(t.expected_delivery_date + 'T12:00:00').toLocaleDateString() : ''}
                    </Typography>
                    <Chip label={deliveryLabel(t)} size="small" sx={{ fontWeight: 600, fontSize: 10, height: 20, ...deliveryChipSx(t) }} />
                    {fullOrder && (
                      <Button size="small" endIcon={<Eye size={14} />} onClick={() => openDetailModal(fullOrder)} sx={{ fontSize: 12 }}>
                        Ver
                      </Button>
                    )}
                  </Box>
                </Box>
              )
            })}
          </Box>
        </Paper>
      )}

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>N° Orden</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Proveedor</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Items</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Fecha</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }} align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                <TableCell sx={{ py: 0.8 }}>#{o.id?.slice(0, 8)}</TableCell>
                <TableCell sx={{ py: 0.8 }}>{o.supplier?.name || '-'}</TableCell>
                <TableCell sx={{ py: 0.8 }}>{o.items?.length || 0} productos</TableCell>
                <TableCell sx={{ py: 0.8 }}><Chip label={translateStatus(o.status)} color={getStatusColor(o.status)} size="small" /></TableCell>
                <TableCell sx={{ py: 0.8 }}>{new Date(o.created_at).toLocaleDateString()}</TableCell>
                <TableCell sx={{ py: 0.8 }} align="center">
                  <Button size="small" endIcon={<Eye size={14} />} onClick={() => openDetailModal(o)} sx={{ fontSize: 12 }}>Ver detalle</Button>
                </TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No hay órdenes</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="md" fullWidth>
        <DialogTitle>Nueva Orden de Compra</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <FormControl>
              <InputLabel>Proveedor</InputLabel>
              <Select value={form.supplier_id} label="Proveedor" onChange={(e) => setForm({ ...form, supplier_id: e.target.value, items: [{ product_id: '', quantity: '' }] })}>
                {suppliers.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
              </Select>
            </FormControl>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField label="Fecha estimada de entrega" type="date" size="small" InputLabelProps={{ shrink: true }} sx={{ width: 250 }} value={form.expected_delivery_date} onChange={(e) => setForm({ ...form, expected_delivery_date: e.target.value })} />
              <TextField label="Notas (opcional)" size="small" sx={{ flex: 1 }} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Box>

            <Typography variant="subtitle2" sx={{ mt: 1 }}>Productos</Typography>
            {form.items.map((item, idx) => (
              <Box key={idx} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <FormControl sx={{ flex: 1 }}>
                  <InputLabel>Producto</InputLabel>
                  <Select value={item.product_id} label="Producto" onChange={(e) => updateItem(idx, 'product_id', e.target.value)} size="small">
                    {filteredProducts.map(p => <MenuItem key={p.id} value={p.id}>{p.name} ({p.unit})</MenuItem>)}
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
          <Button onClick={() => { setOpenCreate(false); setForm({ supplier_id: '', expected_delivery_date: '', notes: '', items: [{ product_id: '', quantity: '' }] }) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreateOrder} disabled={!form.supplier_id || form.items.some(i => !i.product_id || !i.quantity)}>Crear</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDetail} onClose={() => setOpenDetail(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Orden #{selected?.id?.slice(0, 8)}
          <Chip label={translateStatus(selected?.status)} color={getStatusColor(selected?.status)} size="small" sx={{ ml: 1 }} />
        </DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">Proveedor</Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>{selected.supplier?.name || '-'}</Typography>
              </Box>

              {selected.expected_delivery_date && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Fecha estimada de entrega</Typography>
                  <Typography variant="body1">{new Date(selected.expected_delivery_date).toLocaleDateString()}</Typography>
                </Box>
              )}

              {selected.notes && (
                <Box>
                  <Typography variant="caption" color="text.secondary">Notas</Typography>
                  <Typography variant="body1">{selected.notes}</Typography>
                </Box>
              )}

              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Productos</Typography>
                {selected.items?.map((item, idx) => {
                  const pending = item.quantity - (item.received_quantity || 0)
                  return (
                    <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#f5f5f5', p: 1, borderRadius: 1, mb: 0.5 }}>
                      <Typography>{item.product?.name || 'Producto'}</Typography>
                      <Typography>
                        {item.quantity} {item.product?.unit || 'u'}
                        {item.received_quantity > 0 && ` (recibido: ${item.received_quantity})`}
                      </Typography>
                    </Box>
                  )
                })}
              </Box>

              {!['RECEIVED', 'PARTIALLY_RECEIVED', 'CANCELLED'].includes(selected.status) && (
              <Box sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Cambiar estado</Typography>
                <FormControl fullWidth size="small">
                  <Select
                    value={detailStatus}
                    onChange={(e) => {
                      setDetailStatus(e.target.value)
                      if (e.target.value === 'PARTIALLY_RECEIVED') {
                        const initial = {}
                        selected.items?.forEach(item => {
                          initial[item.product_id] = 0
                        })
                        setReceiveQtys(initial)
                      }
                    }}
                  >
                    {(STATUS_TRANSITIONS[selected.status] || []).filter(s => isCompany || s !== 'SENT').map(s => (
                      <MenuItem key={s} value={s}>{translateStatus(s)}</MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {selected.status === 'DRAFT' && detailStatus === 'SENT' && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                    <TextField label="Fecha estimada de entrega" type="date" size="small"
                      InputLabelProps={{ shrink: true }}
                      value={detailDate}
                      onChange={(e) => setDetailDate(e.target.value)} />
                    <TextField label="Notas (opcional)" size="small" multiline rows={2}
                      value={detailNotes}
                      onChange={(e) => setDetailNotes(e.target.value)} />
                  </Box>
                )}

                {needsReceive && selected.items?.map((item) => {
                  const pending = item.quantity - (item.received_quantity || 0)
                  if (pending <= 0) return null
                  return (
                    <Box key={item.product_id} sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1.5 }}>
                      <Typography sx={{ flex: 1 }}>{item.product?.name || 'Producto'}</Typography>
                      <TextField
                        label="Recibido"
                        type="number"
                        size="small"
                        sx={{ width: 110 }}
                        value={receiveQtys[item.product_id] || 0}
                        onChange={(e) => setReceiveQtys({ ...receiveQtys, [item.product_id]: e.target.value })}
                        inputProps={{ min: 0, max: item.quantity }}
                      />
                      <Typography variant="body2" color="text.secondary" sx={{ width: 80 }}>
                        {item.product?.unit || 'u'} / {item.quantity}
                      </Typography>
                    </Box>
                  )
                })}
              </Box>
            )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetail(false)}>Cerrar</Button>
          {detailStatus !== selected?.status && (
            <Button variant="contained" onClick={handleSaveStatus} disabled={detailStatus === 'PARTIALLY_RECEIVED' && Object.values(receiveQtys).every(v => parseFloat(v) <= 0)}>
              Guardar
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default PurchaseOrders
