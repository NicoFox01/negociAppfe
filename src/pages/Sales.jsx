import { useState, useEffect } from 'react'
import {
  Box, Paper, Typography, Button, Card, CardContent, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, TextField, Select, MenuItem, FormControl, InputLabel,
  IconButton, Chip, Switch, FormControlLabel, CircularProgress, Backdrop
} from '@mui/material'
import { Plus, Eye, Trash, ArrowLeft, Check, X } from '@phosphor-icons/react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const STATUS_LABELS = {
  PENDING: 'Pendiente',
  IN_PROGRESS: 'En Proceso',
  COMPLETED: 'Entregado',
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado'
}

const STATUS_COLORS = {
  PENDING: 'warning',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
  CANCELLED: 'error',
  REJECTED: 'error'
}

const PAYMENT_METHODS = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'MERCADOPAGO', label: 'MercadoPago' },
  { value: 'APP_COMIDA', label: 'App de Comida' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'OTRO', label: 'Otro' }
]

const Sales = () => {
  const { user } = useAuth()
  const isCompanyOrEmployee = user?.role === 'COMPANY' || user?.role === 'EMPLOYEE'

  const [orders, setOrders] = useState([])
  const [channels, setChannels] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingAction, setLoadingAction] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [totalCount, setTotalCount] = useState(0)

  const [openWizard, setOpenWizard] = useState(false)
  const [step, setStep] = useState(1)
  const [saleData, setSaleData] = useState({
    customer_name: '',
    customer_phone: '',
    channel_id: '',
    items: [],
    notes: '',
    payment_method: 'EFECTIVO',
    is_direct: false
  })
  const [channelPrices, setChannelPrices] = useState({})
  const [wizardQty, setWizardQty] = useState(1)
  const [wizardProductId, setWizardProductId] = useState('')

  const [openDetail, setOpenDetail] = useState(false)
  const [detailOrder, setDetailOrder] = useState(null)

  const [openReasonDialog, setOpenReasonDialog] = useState(false)
  const [reasonTarget, setReasonTarget] = useState(null)
  const [reasonText, setReasonText] = useState('')

  useEffect(() => { fetchData() }, [page, rowsPerPage])

  const fetchData = async () => {
    try {
      const oRes = await api.get('/sales/clientOrder', { params: { skip: page * rowsPerPage, limit: rowsPerPage } })
      setOrders(oRes.data?.items || [])
      setTotalCount(oRes.data?.total || 0)
    } catch (error) {
      console.error('Error fetching orders:', error)
    }
    try {
      const cRes = await api.get('/sales/channels')
      setChannels(cRes.data || [])
    } catch (error) {
      console.error('Error fetching channels:', error)
    }
    try {
      const pRes = await api.get('/products/')
      setProducts((pRes.data || []).filter(
        p => p.product_type === 'PRODUCT_ELABORATED' || p.product_type === 'PRODUCT_PURCHASED'
      ))
    } catch (error) {
      console.error('Error fetching products:', error)
    }
    setLoading(false)
  }

  const fetchChannelPrices = async (channelId) => {
    try {
      const res = await api.get(`/sales/channels/${channelId}/prices`)
      const map = {}
      ;(res.data || []).forEach(p => { map[p.product_id] = p.price })
      setChannelPrices(map)
    } catch (error) {
      console.error('Error fetching prices:', error)
      setChannelPrices({})
    }
  }

  const handleChannelChange = async (channelId) => {
    setSaleData(prev => ({ ...prev, channel_id: channelId, items: [] }))
    if (channelId) await fetchChannelPrices(channelId)
  }

  const handleNextStep = () => {
    if (step === 1) {
      if (!saleData.customer_name?.trim()) return alert('Ingresa el nombre del cliente')
      if (!saleData.channel_id) return alert('Selecciona un canal de venta')
    }
    if (step === 2 && saleData.items.length === 0) return alert('Agrega al menos un producto')
    setStep(prev => prev + 1)
  }

  const handlePrevStep = () => setStep(prev => prev - 1)

  const handleAddItem = () => {
    if (!wizardProductId) return alert('Selecciona un producto')
    const product = products.find(p => p.id === wizardProductId)
    const price = channelPrices[wizardProductId]
    if (saleData.items.find(i => i.product_id === wizardProductId)) return alert('El producto ya está agregado')
    setSaleData(prev => ({
      ...prev,
      items: [...prev.items, { product_id: wizardProductId, product_name: product?.name || '', quantity: wizardQty, unit_price: price }]
    }))
    setWizardProductId('')
    setWizardQty(1)
  }

  const handleRemoveItem = (idx) => {
    setSaleData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }))
  }

  const handleConfirmSale = async () => {
    setLoadingAction(true)
    try {
      const payload = {
        channel_id: saleData.channel_id,
        customer_name: saleData.customer_name,
        customer_phone: saleData.customer_phone || undefined,
        payment_method: saleData.payment_method,
        items: saleData.items.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
        notes: saleData.notes || undefined
      }
      if (saleData.is_direct) payload.status = 'COMPLETED'
      await api.post('/sales/clientOrder', payload)
      setOpenWizard(false)
      resetWizard()
      await fetchData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al crear venta')
    } finally {
      setLoadingAction(false)
    }
  }

  const resetWizard = () => {
    setStep(1)
    setSaleData({
      customer_name: '', customer_phone: '', channel_id: '',
      items: [], notes: '', payment_method: 'EFECTIVO', is_direct: false
    })
    setChannelPrices({})
    setWizardQty(1)
    setWizardProductId('')
  }

  const handleOpenDetail = (order) => {
    setDetailOrder(order)
    setOpenDetail(true)
  }

  const handleChangeStatus = async (orderId, newStatus, notes) => {
    setLoadingAction(true)
    try {
      const payload = { status: newStatus }
      if (notes) payload.notes = notes
      await api.patch(`/sales/clientOrder/${orderId}`, payload)
      setOpenDetail(false)
      setDetailOrder(null)
      await fetchData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al cambiar estado')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleOpenReason = (orderId, newStatus) => {
    setReasonTarget({ orderId, newStatus })
    setReasonText('')
    setOpenReasonDialog(true)
  }

  const handleConfirmReason = async () => {
    setOpenReasonDialog(false)
    await handleChangeStatus(reasonTarget.orderId, reasonTarget.newStatus, reasonText)
    setReasonTarget(null)
  }

  const pendingOrders = orders.filter(o => o.status === 'PENDING')
  const inProgressOrders = orders.filter(o => o.status === 'IN_PROGRESS')
  const completedOrders = orders.filter(o => o.status === 'COMPLETED')

  const totalItems = (items) => items.reduce((s, i) => s + i.quantity, 0)
  const totalAmount = (items) => items.reduce((s, i) => s + i.quantity * i.unit_price, 0)

  const getChannelName = (channelId) => channels.find(c => c.id === channelId)?.name || '-'

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Ventas</Typography>
        {isCompanyOrEmployee && (
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => { resetWizard(); setOpenWizard(true) }}>
            Nueva Venta
          </Button>
        )}
      </Box>

      {pendingOrders.length > 0 && (
        <Box>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Pedidos Pendientes</Typography>
          <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
            {pendingOrders.map(order => (
              <Card key={order.id} sx={{ minWidth: 220, cursor: 'pointer', '&:hover': { boxShadow: 4 } }} onClick={() => handleOpenDetail(order)}>
                <CardContent>
                  <Typography variant="subtitle2">{order.customer_name || 'Sin nombre'}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {getChannelName(order.channel_id)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {order.items?.length || 0} items · ${order.total_amount?.toFixed(2)}
                  </Typography>
                  <Chip label={STATUS_LABELS[order.status]} color={STATUS_COLORS[order.status]} size="small" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      {inProgressOrders.length > 0 && (
        <Box>
          <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Pedidos en Proceso</Typography>
          <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
            {inProgressOrders.map(order => (
              <Card key={order.id} sx={{ minWidth: 220, cursor: 'pointer', '&:hover': { boxShadow: 4 } }} onClick={() => handleOpenDetail(order)}>
                <CardContent>
                  <Typography variant="subtitle2">{order.customer_name || 'Sin nombre'}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {getChannelName(order.channel_id)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {order.items?.length || 0} items · ${order.total_amount?.toFixed(2)}
                  </Typography>
                  <Chip label={STATUS_LABELS[order.status]} color={STATUS_COLORS[order.status]} size="small" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            ))}
          </Box>
        </Box>
      )}

      <Box>
        <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Ventas Entregadas</Typography>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f8fafc' }}>
                <TableCell sx={{ fontWeight: 600 }}>Cliente</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Canal</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Total</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Método de Pago</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Fecha</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {completedOrders.map(order => (
                <TableRow key={order.id} hover>
                  <TableCell>{order.customer_name || '-'}</TableCell>
                  <TableCell>{getChannelName(order.channel_id)}</TableCell>
                  <TableCell>${order.total_amount?.toFixed(2)}</TableCell>
                  <TableCell>{order.payment_method || '-'}</TableCell>
                  <TableCell>
                    <Chip label={STATUS_LABELS[order.status]} color={STATUS_COLORS[order.status]} size="small" />
                  </TableCell>
                  <TableCell>{new Date(order.created_at).toLocaleString()}</TableCell>
                </TableRow>
              ))}
              {completedOrders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>No hay ventas entregadas</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Dialog open={openWizard} onClose={() => { setOpenWizard(false); resetWizard() }} maxWidth="md" fullWidth>
        {step === 1 && (
          <>
            <DialogTitle>Nueva Venta — Datos del Cliente</DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
                <TextField
                  fullWidth label="Nombre del Cliente" value={saleData.customer_name}
                  onChange={e => setSaleData({ ...saleData, customer_name: e.target.value })}
                  autoFocus
                />
                <TextField
                  fullWidth label="Teléfono" value={saleData.customer_phone}
                  onChange={e => setSaleData({ ...saleData, customer_phone: e.target.value })}
                />
              </Box>
              <FormControl fullWidth margin="normal">
                <InputLabel>Canal de Venta</InputLabel>
                <Select
                  value={saleData.channel_id} label="Canal de Venta"
                  onChange={e => handleChannelChange(e.target.value)}
                >
                  {channels.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControlLabel
                control={<Switch checked={saleData.is_direct} onChange={e => setSaleData({ ...saleData, is_direct: e.target.checked })} />}
                label="Venta Directa (completar al instante)"
                sx={{ mt: 1 }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => { setOpenWizard(false); resetWizard() }}>Cancelar</Button>
              <Button variant="contained" onClick={handleNextStep}>Continuar</Button>
            </DialogActions>
          </>
        )}

        {step === 2 && (
          <>
            <DialogTitle>Nueva Venta — Productos</DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end', mb: 2 }}>
                <FormControl sx={{ minWidth: 300 }}>
                  <InputLabel>Producto</InputLabel>
                  <Select
                    value={wizardProductId}
                    label="Producto"
                    onChange={e => setWizardProductId(e.target.value)}
                  >
                    <MenuItem value="" disabled>Seleccionar producto</MenuItem>
                    {products
                      .filter(p => channelPrices[p.id] !== undefined)
                      .map(p => (
                        <MenuItem key={p.id} value={p.id}>
                          {p.name} — ${channelPrices[p.id]}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Cantidad" type="number" size="small"
                  value={wizardQty} onChange={e => setWizardQty(parseInt(e.target.value) || 1)}
                  sx={{ width: 100 }}
                  inputProps={{ min: 1, step: 1 }}
                />
                <Button variant="contained" onClick={handleAddItem}>Agregar</Button>
              </Box>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Producto</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Cant.</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Precio</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Subtotal</TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {saleData.items.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{item.product_name}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>${item.unit_price?.toFixed(2)}</TableCell>
                        <TableCell>${(item.quantity * item.unit_price).toFixed(2)}</TableCell>
                        <TableCell>
                          <IconButton size="small" onClick={() => handleRemoveItem(idx)} color="error">
                            <Trash size={16} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                    {saleData.items.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 2 }}>No hay productos agregados</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <Typography variant="h6" sx={{ textAlign: 'right', mt: 2 }}>
                Total: ${totalAmount(saleData.items).toFixed(2)}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={handlePrevStep} startIcon={<ArrowLeft size={16} />}>Volver</Button>
              <Button variant="contained" onClick={handleNextStep} disabled={saleData.items.length === 0}>Continuar</Button>
            </DialogActions>
          </>
        )}

        {step === 3 && (
          <>
            <DialogTitle>Nueva Venta — Confirmar</DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <Box sx={{ flex: 1, p: 1.5, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">Cliente</Typography>
                  <Typography variant="body2" fontWeight={500}>{saleData.customer_name}</Typography>
                </Box>
                <Box sx={{ flex: 1, p: 1.5, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">Canal</Typography>
                  <Typography variant="body2" fontWeight={500}>{getChannelName(saleData.channel_id)}</Typography>
                </Box>
                <Box sx={{ flex: 1, p: 1.5, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">Tipo</Typography>
                  <Typography variant="body2" fontWeight={500}>{saleData.is_direct ? 'Venta Directa' : 'Con Flujo'}</Typography>
                </Box>
              </Box>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Producto</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Cant.</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Precio</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Subtotal</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {saleData.items.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.product_name}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>${item.unit_price?.toFixed(2)}</TableCell>
                      <TableCell>${(item.quantity * item.unit_price).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Typography variant="h6" sx={{ textAlign: 'right', mt: 2, mb: 2 }}>
                Total: ${totalAmount(saleData.items).toFixed(2)}
              </Typography>
              <FormControl fullWidth margin="normal">
                <InputLabel>Método de Pago</InputLabel>
                <Select
                  value={saleData.payment_method} label="Método de Pago"
                  onChange={e => setSaleData({ ...saleData, payment_method: e.target.value })}
                >
                  {PAYMENT_METHODS.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                fullWidth label="Notas (opcional)" multiline rows={2} margin="normal"
                value={saleData.notes}
                onChange={e => setSaleData({ ...saleData, notes: e.target.value })}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handlePrevStep} startIcon={<ArrowLeft size={16} />}>Volver</Button>
              <Button variant="contained" onClick={handleConfirmSale}>Confirmar Venta</Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={openDetail} onClose={() => { setOpenDetail(false); setDetailOrder(null) }} maxWidth="sm" fullWidth>
        {detailOrder && (
          <>
            <DialogTitle>
              Detalle de Venta
              <IconButton
                onClick={() => { setOpenDetail(false); setDetailOrder(null) }}
                sx={{ position: 'absolute', right: 8, top: 8 }}
              >
                <X size={20} />
              </IconButton>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Cliente</Typography>
                  <Typography variant="body2">{detailOrder.customer_name || 'Sin nombre'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Canal</Typography>
                  <Typography variant="body2">{getChannelName(detailOrder.channel_id)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Estado</Typography>
                  <Chip label={STATUS_LABELS[detailOrder.status]} color={STATUS_COLORS[detailOrder.status]} size="small" />
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Total</Typography>
                  <Typography variant="body2" fontWeight={600}>${detailOrder.total_amount?.toFixed(2)}</Typography>
                </Box>
              </Box>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Producto</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Cant.</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Precio</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>Subtotal</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {detailOrder.items?.map((item, idx) => {
                    const product = products.find(p => p.id === item.product_id)
                    return (
                      <TableRow key={idx}>
                        <TableCell>{product?.name || '-'}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>${item.unit_price?.toFixed(2)}</TableCell>
                        <TableCell>${(item.quantity * item.unit_price).toFixed(2)}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {detailOrder.notes && (
                <Box sx={{ mt: 2, p: 1.5, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                  <Typography variant="caption" color="text.secondary">Notas</Typography>
                  <Typography variant="body2">{detailOrder.notes}</Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
              {detailOrder.status === 'PENDING' && (
                <>
                  <Button variant="outlined" color="error" onClick={() => handleOpenReason(detailOrder.id, 'CANCELLED')}>
                    Cancelar
                  </Button>
                  <Button variant="contained" color="info" onClick={() => handleChangeStatus(detailOrder.id, 'IN_PROGRESS')} sx={{ ml: 1 }}>
                    En Proceso
                  </Button>
                </>
              )}
              {detailOrder.status === 'IN_PROGRESS' && (
                <>
                  <Button variant="outlined" color="error" onClick={() => handleOpenReason(detailOrder.id, 'REJECTED')}>
                    Rechazar
                  </Button>
                  <Button variant="contained" color="success" onClick={() => handleChangeStatus(detailOrder.id, 'COMPLETED')} sx={{ ml: 1 }}>
                    Entregado
                  </Button>
                </>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={openReasonDialog} onClose={() => setOpenReasonDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {reasonTarget?.newStatus === 'CANCELLED' ? 'Cancelar Venta' : 'Rechazar Venta'}
          <IconButton onClick={() => setOpenReasonDialog(false)} sx={{ position: 'absolute', right: 8, top: 8 }}>
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth multiline rows={3} margin="normal" autoFocus
            label="Motivo (opcional)"
            value={reasonText}
            onChange={e => setReasonText(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Button onClick={() => setOpenReasonDialog(false)}>Volver</Button>
          <Button variant="contained" color="error" onClick={handleConfirmReason}>
            {reasonTarget?.newStatus === 'CANCELLED' ? 'Cancelar' : 'Rechazar'}
          </Button>
        </DialogActions>
      </Dialog>

      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0) }}
        labelRowsPerPage="Filas por página"
      />

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default Sales
