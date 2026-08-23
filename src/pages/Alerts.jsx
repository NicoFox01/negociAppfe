import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Grid, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Card, CardContent, CardActions, IconButton, Chip, Select, MenuItem, FormControl, InputLabel, CircularProgress, Backdrop } from '@mui/material'
import { Plus, Pencil, Bell, BellSlash, Warning, Package } from '@phosphor-icons/react'
import api from '../services/api'

const typeConfig = {
  RAW_MATERIAL: { label: 'Materia Prima', color: '#f28c28' },
  PRODUCT_INTERMEDIATE: { label: 'Producto Intermedio', color: '#a855f7' },
  PRODUCT_ELABORATED: { label: 'Producto Elaborado', color: '#2fb7b3' },
  PRODUCT_PURCHASED: { label: 'Producto Comprado', color: '#6366f1' }
}

const Alerts = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [openForm, setOpenForm] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState({ product_id: '', min_stock_alert: '' })
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => { fetchProducts() }, [])

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products/')
      setProducts(response.data || [])
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const productsWithAlert = products.filter(p => p.enable_alert || (p.min_stock_alert != null && p.min_stock_alert > 0))

  const noStock = productsWithAlert.filter(p => p.stock_quantity === 0)
  const lowStock = productsWithAlert.filter(p => p.stock_quantity > 0 && p.min_stock_alert != null && p.stock_quantity <= p.min_stock_alert)
  const okStock = productsWithAlert.filter(p => !(p.stock_quantity === 0 || (p.min_stock_alert != null && p.stock_quantity <= p.min_stock_alert)))

  const handleSave = async () => {
    setLoadingAction(true)
    try {
      const payload = { min_stock_alert: parseFloat(form.min_stock_alert), enable_alert: true }
      await api.patch(`/alerts/products/${form.product_id}/alert-config`, payload)
      setOpenForm(false)
      setEditingProduct(null)
      setForm({ product_id: '', min_stock_alert: '' })
      fetchProducts()
    } catch (error) {
      const detail = error.response?.data?.detail || error.response?.data || 'Error al guardar'
      console.error('Alert save error:', detail)
      alert(typeof detail === 'string' ? detail : JSON.stringify(detail))
    } finally {
      setLoadingAction(false)
    }
  }

  const handleEdit = async () => {
    if (!editingProduct) return
    setLoadingAction(true)
    try {
      const payload = { min_stock_alert: parseFloat(form.min_stock_alert), enable_alert: true }
      await api.patch(`/alerts/products/${editingProduct.id}/alert-config`, payload)
      setOpenForm(false)
      setEditingProduct(null)
      setForm({ product_id: '', min_stock_alert: '' })
      fetchProducts()
    } catch (error) {
      const detail = error.response?.data?.detail || error.response?.data || 'Error al guardar'
      console.error('Alert edit error:', detail)
      alert(typeof detail === 'string' ? detail : JSON.stringify(detail))
    } finally {
      setLoadingAction(false)
    }
  }

  const handleToggle = async (product) => {
    setLoadingAction(true)
    try {
      await api.patch(`/alerts/products/${product.id}/alert-config`, { enable_alert: !product.enable_alert })
      fetchProducts()
    } catch (error) {
      alert('Error al cambiar alerta')
    } finally {
      setLoadingAction(false)
    }
  }

  const openEditDialog = (product) => {
    setEditingProduct(product)
    setForm({ product_id: product.id, min_stock_alert: product.min_stock_alert?.toString() || '' })
    setOpenForm(true)
  }

  const openCreateDialog = () => {
    setEditingProduct(null)
    setForm({ product_id: '', min_stock_alert: '' })
    setOpenForm(true)
  }

  const availableProducts = products.filter(p => {
    if (editingProduct) return p.id === editingProduct.id
    return !productsWithAlert.find(a => a.id === p.id)
  })

  const getTypeColor = (type) => typeConfig[type]?.color || '#666'
  const getTypeLabel = (type) => typeConfig[type]?.label || type

  const getStockStatus = (p) => {
    if (p.stock_quantity === 0) return { label: 'Sin stock', color: 'error' }
    if (p.min_stock_alert != null && p.stock_quantity <= p.min_stock_alert) return { label: 'Stock bajo', color: 'warning' }
    return { label: 'Normal', color: 'success' }
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Alertas de Stock</Typography>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={openCreateDialog}>
          Agregar Alerta
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2 }}>
        <Paper sx={{ flex: 1, p: 2, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fff5f5' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#d32f2f' }} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Sin stock:</Typography>
          <Typography variant="body2">{noStock.length}</Typography>
        </Paper>
        <Paper sx={{ flex: 1, p: 2, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fffde7' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#ed6c02' }} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Stock bajo:</Typography>
          <Typography variant="body2">{lowStock.length}</Typography>
        </Paper>
        <Paper sx={{ flex: 1, p: 2, display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#f0fff4' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#2e7d32' }} />
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Normal:</Typography>
          <Typography variant="body2">{okStock.length}</Typography>
        </Paper>
      </Box>

      {productsWithAlert.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center' }}>
          <Warning size={48} color="#ccc" />
          <Typography color="text.secondary" sx={{ mt: 2, mb: 1 }}>No hay alertas configuradas</Typography>
          <Typography variant="body2" color="text.disabled">Agregá productos para recibir alertas cuando el stock esté bajo</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {productsWithAlert.map((p) => {
            const status = getStockStatus(p)
            return (
              <Grid item xs={12} sm={6} md={4} lg={3} key={p.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderLeft: 4, borderColor: p.enable_alert ? getTypeColor(p.product_type) : '#e0e0e0', opacity: p.enable_alert ? 1 : 0.6, '&:hover': { boxShadow: 4 } }}>
                  <CardContent sx={{ flexGrow: 1, pb: 1, px: 1.5, pt: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2, fontSize: 13 }}>{p.name}</Typography>
                      <Chip label={getTypeLabel(p.product_type)} size="small" sx={{ bgcolor: getTypeColor(p.product_type), color: '#fff', fontWeight: 600, fontSize: 10, height: 20 }} />
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mt: 1.5 }}>
                      <Package size={16} color="#666" />
                      <Typography variant="h5" sx={{ fontWeight: 700 }}>{p.stock_quantity}</Typography>
                      <Typography variant="caption" color="text.secondary">{p.unit}</Typography>
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      Mínimo: {p.min_stock_alert ?? '-'} {p.unit}
                    </Typography>

                    <Chip
                      label={status.label}
                      color={status.color}
                      size="small"
                      sx={{ mt: 1, fontWeight: 600, height: 22 }}
                    />
                  </CardContent>

                  <CardActions sx={{ justifyContent: 'flex-end', pt: 0, px: 1, pb: 0.5 }}>
                    <IconButton
                      size="small"
                      onClick={() => handleToggle(p)}
                      title={p.enable_alert ? 'Desactivar alerta' : 'Activar alerta'}
                    >
                      {p.enable_alert ? <Bell size={16} color="#f28c28" weight="fill" /> : <BellSlash size={16} color="#999" />}
                    </IconButton>
                    <IconButton size="small" onClick={() => openEditDialog(p)} title="Editar alerta">
                      <Pencil size={16} />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      )}

      <Dialog open={openForm} onClose={() => { setOpenForm(false); setEditingProduct(null); setForm({ product_id: '', min_stock_alert: '' }) }} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pr: 2 }}>
          {editingProduct ? 'Editar Alerta' : 'Nueva Alerta'}
          {(() => {
            const selected = editingProduct || products.find(p => p.id === form.product_id)
            if (!selected) return null
            return <Chip label={getTypeLabel(selected.product_type)} size="small" sx={{ bgcolor: getTypeColor(selected.product_type), color: '#fff', fontWeight: 600, fontSize: 11, height: 22 }} />
          })()}
        </DialogTitle>
        <DialogContent>
          {!editingProduct ? (
            <FormControl fullWidth margin="normal">
              <InputLabel>Producto</InputLabel>
              <Select value={form.product_id} label="Producto" onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                {availableProducts.map(p => (
                  <MenuItem key={p.id} value={p.id}>{p.name} {p.sku ? `(${p.sku})` : ''}</MenuItem>
                ))}
              </Select>
            </FormControl>
          ) : (
            <Typography variant="body1" sx={{ mt: 1, mb: 1, fontWeight: 600 }}>{editingProduct.name}</Typography>
          )}

          {(() => {
            const selected = editingProduct || products.find(p => p.id === form.product_id)
            if (!selected) return null
            return (
              <Box sx={{ mt: 2 }}>
                <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ width: '55%' }}>Alerta si el stock baja de este valor</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ width: '45%', textAlign: 'center' }}>Unidad</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2, mt: 0.5, alignItems: 'flex-start' }}>
                  <Box sx={{ width: '55%' }}>
                    <TextField
                      fullWidth
                      label="Stock mínimo"
                      type="number"
                      value={form.min_stock_alert}
                      onChange={(e) => setForm({ ...form, min_stock_alert: e.target.value })}
                    />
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
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpenForm(false); setEditingProduct(null); setForm({ product_id: '', min_stock_alert: '' }) }}>Cancelar</Button>
          <Button variant="contained" onClick={editingProduct ? handleEdit : handleSave} disabled={!form.min_stock_alert || (!editingProduct && !form.product_id)}>
            {editingProduct ? 'Guardar' : 'Crear'}
          </Button>
        </DialogActions>
      </Dialog>

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default Alerts
