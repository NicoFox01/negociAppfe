import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TablePagination, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Select, MenuItem, FormControl, InputLabel, IconButton, Chip, Backdrop, CircularProgress } from '@mui/material'
import { Plus, Trash, Eye, Warning } from '@phosphor-icons/react'
import Swal from 'sweetalert2'
import api from '../services/api'

const Production = () => {
  const [transforms, setTransforms] = useState([])
  const [adjustments, setAdjustments] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [mermaOpen, setMermaOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [selectedTransform, setSelectedTransform] = useState(null)
  const [form, setForm] = useState({ outputs: [{ product_id: '', quantity: '' }], inputs: [] })
  const [mermaForm, setMermaForm] = useState({ product_id: '', quantity: '', reason: '' })
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [tRes, pRes, adjRes] = await Promise.all([
        api.get('/production/transforms'),
        api.get('/products/'),
        api.get('/inventory/transactions', { params: { skip: 0, limit: 100 } })
      ])
      setTransforms(tRes.data || [])
      setProducts(pRes.data || [])
      setAdjustments((adjRes.data?.items || []).filter(a => a.transaction_type === 'ADJUSTMENT'))
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    const insufficient = form.inputs.filter(i => {
      const product = products.find(p => p.id === i.product_id)
      return product && parseFloat(i.quantity) > product.stock_quantity
    })
    if (insufficient.length > 0) {
      Swal.fire({
        icon: 'error',
        title: 'Stock insuficiente',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        zIndex: 99999,
      })
      return
    }
    setLoadingAction(true)
    try {
      const payload = {
        outputs: form.outputs.map(o => ({ product_id: o.product_id, quantity: parseFloat(o.quantity) })),
        inputs: form.inputs.map(i => ({ product_id: i.product_id, quantity: parseFloat(i.quantity) })),
      }
      await api.post('/production/transform', payload)
      setOpen(false)
      setForm({ outputs: [{ product_id: '', quantity: '' }], inputs: [] })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleMerma = async () => {
    setLoadingAction(true)
    try {
      const payload = {
        transaction_type: 'ADJUSTMENT',
        product_id: mermaForm.product_id,
        quantity: -Math.abs(parseFloat(mermaForm.quantity)),
        reason: mermaForm.reason || null,
      }
      await api.post('/inventory/adjust', payload)
      setMermaOpen(false)
      setMermaForm({ product_id: '', quantity: '', reason: '' })
      fetchData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al registrar merma')
    } finally {
      setLoadingAction(false)
    }
  }

  const getProductName = (id) => {
    const p = products.find(p => p.id === id)
    return p?.name || id
  }

  const getProductUnit = (id) => {
    const p = products.find(p => p.id === id)
    return p?.unit || ''
  }

  const allEntries = [
    ...transforms.map(t => ({ ...t, _type: 'transformacion' })),
    ...adjustments.map(a => ({ ...a, _type: 'merma' })),
  ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const paginatedEntries = allEntries.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

  const updateOutput = (field, value) => {
    const newOutputs = [...form.outputs]
    newOutputs[0][field] = value
    setForm({ ...form, outputs: newOutputs })
  }

  const addInput = () => setForm({ ...form, inputs: [...form.inputs, { product_id: '', quantity: '' }] })

  const removeInput = (idx) => setForm({ ...form, inputs: form.inputs.filter((_, i) => i !== idx) })

  const updateInput = (idx, field, value) => {
    const newInputs = [...form.inputs]
    newInputs[idx][field] = value
    setForm({ ...form, inputs: newInputs })
  }

  const inputProducts = products.filter(p => p.product_type === 'RAW_MATERIAL' || p.product_type === 'PRODUCT_INTERMEDIATE')
  const producibleProducts = products.filter(p => p.product_type !== 'RAW_MATERIAL')

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Producción</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>Nueva Transformación</Button>
          <Button variant="outlined" color="warning" startIcon={<Warning size={18} />} onClick={() => setMermaOpen(true)}>Registrar Merma</Button>
        </Box>
      </Box>

      <TableContainer component={Paper} sx={{ maxWidth: 700, mx: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Fecha</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Tipo</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }}>Realizado por</TableCell>
              <TableCell sx={{ fontWeight: 600, py: 1 }} align="center">Detalle</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedEntries.map((entry) => (
              <TableRow key={entry.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                <TableCell sx={{ py: 0.8 }}>{new Date(entry.created_at).toLocaleDateString()}</TableCell>
                <TableCell sx={{ py: 0.8 }}>
                  <Chip
                    label={entry._type === 'transformacion' ? 'Transformación' : 'Merma'}
                    size="small"
                    color={entry._type === 'transformacion' ? 'primary' : 'warning'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell sx={{ py: 0.8 }}>{entry.user_full_name || entry.user_name || '-'}</TableCell>
                <TableCell sx={{ py: 0.8 }} align="center">
                  <Button size="small" endIcon={<Eye size={14} />} onClick={() => { setSelectedTransform(entry); setDetailsOpen(true) }} sx={{ fontSize: 12 }}>
                    Ver más
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {paginatedEntries.length === 0 && (
              <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}>No hay registros</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {selectedTransform?._type === 'transformacion' ? 'Detalle de Transformación' : 'Detalle de Merma'}
        </DialogTitle>
        <DialogContent>
          {selectedTransform && selectedTransform._type === 'transformacion' && (
            <>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                {new Date(selectedTransform.created_at).toLocaleDateString()} — {selectedTransform.user_full_name || selectedTransform.user_name || 'Usuario'}
              </Typography>

              <Typography variant="subtitle2" sx={{ color: '#2fb7b3', mb: 1 }}>Producto obtenido</Typography>
              {selectedTransform.outputs?.map((o, idx) => (
                <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#f0fdf4', p: 1.5, borderRadius: 1, mb: 2 }}>
                  <Typography sx={{ fontWeight: 600 }}>{o.product?.name || 'Producto'}</Typography>
                  <Chip label={`+${o.quantity} ${o.product?.unit || ''}`} color="success" size="small" sx={{ fontWeight: 600 }} />
                </Box>
              ))}

              <Typography variant="subtitle2" sx={{ color: '#c8453a', mb: 1 }}>Insumos consumidos</Typography>
              {selectedTransform.inputs?.map((i, idx) => (
                <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#fef2f2', p: 1.5, borderRadius: 1, mb: 1 }}>
                  <Typography sx={{ fontWeight: 600 }}>{i.product?.name || 'Producto'}</Typography>
                  <Chip label={`-${i.quantity} ${i.product?.unit || ''}`} color="error" size="small" sx={{ fontWeight: 600 }} />
                </Box>
              ))}
            </>
          )}
          {selectedTransform && selectedTransform._type === 'merma' && (
            <>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                {new Date(selectedTransform.created_at).toLocaleDateString()} — {selectedTransform.user_full_name || selectedTransform.user_name || 'Usuario'}
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#fff7ed', p: 1.5, borderRadius: 1, mb: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Producto</Typography>
                  <Typography sx={{ fontWeight: 600 }}>{getProductName(selectedTransform.product_id)}</Typography>
                </Box>
                <Chip label={`-${Math.abs(selectedTransform.quantity)} ${getProductUnit(selectedTransform.product_id)}`} color="warning" size="small" sx={{ fontWeight: 600 }} />
              </Box>

              {selectedTransform.reason && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">Motivo</Typography>
                  <Typography>{selectedTransform.reason}</Typography>
                </Box>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Transformación</DialogTitle>
        <DialogContent>
          <Typography variant="subtitle2" sx={{ mb: 1, mt: 1 }}>Producto a producir</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <FormControl sx={{ flex: 1 }}>
              <InputLabel>Producto</InputLabel>
              <Select value={form.outputs[0].product_id} label="Producto" onChange={(e) => updateOutput('product_id', e.target.value)}>
                {producibleProducts.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Cantidad" type="number" size="small" sx={{ width: 120 }} value={form.outputs[0].quantity} onChange={(e) => updateOutput('quantity', e.target.value)} />
            {getProductUnit(form.outputs[0].product_id) && (
              <Typography sx={{ alignSelf: 'center', width: 32, textAlign: 'center', fontWeight: 600, color: 'text.secondary' }}>
                {getProductUnit(form.outputs[0].product_id)}
              </Typography>
            )}
          </Box>

          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Insumos</Typography>
            {form.inputs.map((input, idx) => (
              <Box key={idx} sx={{ display: 'flex', gap: 1, mb: 1 }}>
                <FormControl sx={{ flex: 1 }}>
                  <InputLabel>Insumo</InputLabel>
                  <Select value={input.product_id} label="Insumo" onChange={(e) => updateInput(idx, 'product_id', e.target.value)} size="small">
                    {inputProducts.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Cantidad" type="number" size="small" sx={{ width: 100 }} value={input.quantity} onChange={(e) => updateInput(idx, 'quantity', e.target.value)} />
                {getProductUnit(input.product_id) && (
                  <Typography sx={{ alignSelf: 'center', width: 32, textAlign: 'center', fontWeight: 600, color: 'text.secondary' }}>
                    {getProductUnit(input.product_id)}
                  </Typography>
                )}
                <IconButton size="small" color="error" onClick={() => removeInput(idx)}><Trash size={18} /></IconButton>
              </Box>
            ))}
            <Button size="small" startIcon={<Plus size={16} />} onClick={addInput}>Agregar Insumo</Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Crear</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={mermaOpen} onClose={() => setMermaOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Merma</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <FormControl>
              <InputLabel>Producto</InputLabel>
              <Select value={mermaForm.product_id} label="Producto" onChange={(e) => setMermaForm({ ...mermaForm, product_id: e.target.value })}>
                {products.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>

            {(() => {
              const selected = products.find(p => p.id === mermaForm.product_id)
              if (!selected) return null
              return (
                <Box>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ width: '55%' }}>Cantidad a descontar</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ width: '45%', textAlign: 'center' }}>Unidad</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 2, mt: 0.5, alignItems: 'flex-start' }}>
                    <Box sx={{ width: '55%' }}>
                      <TextField fullWidth label="Cantidad" type="number" value={mermaForm.quantity} onChange={(e) => setMermaForm({ ...mermaForm, quantity: e.target.value })} />
                    </Box>
                    <Box sx={{ width: '45%', display: 'flex', justifyContent: 'center' }}>
                      <Paper variant="outlined" sx={{ width: '50%', py: 1.8, bgcolor: '#f5f5f5', textAlign: 'center' }}>
                        <Typography variant="body1" sx={{ fontWeight: 700 }}>{selected.unit}</Typography>
                      </Paper>
                    </Box>
                  </Box>
                </Box>
              )
            })()}

            <TextField label="Motivo (opcional)" size="small" value={mermaForm.reason} onChange={(e) => setMermaForm({ ...mermaForm, reason: e.target.value })} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMermaOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="warning" onClick={handleMerma}>Registrar</Button>
        </DialogActions>
      </Dialog>

      <TablePagination
        component="div"
        count={allEntries.length}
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

export default Production
