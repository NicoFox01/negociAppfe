import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Grid, TextField, Card, CardContent, IconButton, Chip, Select, MenuItem, FormControl, InputLabel, CircularProgress, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material'
import { Bell, BellSlash, Barcode, Package, Trash } from '@phosphor-icons/react'
import api from '../services/api'

const typeConfig = {
  RAW_MATERIAL: { label: 'Materia Prima', color: '#f28c28' },
  PRODUCT_INTERMEDIATE: { label: 'Producto Intermedio', color: '#a855f7' },
  PRODUCT_ELABORATED: { label: 'Producto Elaborado', color: '#2fb7b3' },
  PRODUCT_PURCHASED: { label: 'Producto Comprado', color: '#6366f1' }
}

const wasteReasonLabels = {
  ROTTEN: 'Podrido',
  BROKEN: 'Roto',
  EXPIRED: 'Vencido',
  OTHER: 'Otro'
}

const Inventory = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [wasteOpen, setWasteOpen] = useState(false)
  const [wasteSaving, setWasteSaving] = useState(false)
  const [wasteList, setWasteList] = useState([])
  const [wasteForm, setWasteForm] = useState({ product_id: '', quantity: '', reason: 'ROTTEN', notes: '' })

  useEffect(() => {
    fetchProducts()
    fetchWaste()
  }, [])

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products/')
      setProducts(response.data)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWaste = async () => {
    try {
      const response = await api.get('/inventory/waste', { params: { period: 'today' } })
      setWasteList(response.data?.items || [])
    } catch (error) {
      console.error('Error fetching waste:', error)
    }
  }

  const openWasteModal = () => {
    setWasteForm({ product_id: '', quantity: '', reason: 'ROTTEN', notes: '' })
    setWasteOpen(true)
  }

  const handleWasteSubmit = async () => {
    if (!wasteForm.product_id || !wasteForm.quantity || Number(wasteForm.quantity) <= 0) {
      alert('Seleccioná un producto y una cantidad válida')
      return
    }
    setWasteSaving(true)
    try {
      await api.post('/inventory/waste', {
        product_id: wasteForm.product_id,
        quantity: Number(wasteForm.quantity),
        reason: wasteForm.reason,
        notes: wasteForm.notes || null
      })
      setWasteOpen(false)
      fetchProducts()
      fetchWaste()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al registrar la merma')
    } finally {
      setWasteSaving(false)
    }
  }

  const handleToggleAlert = async (product) => {
    try {
      await api.patch(`/products/${product.id}`, { enable_alert: !product.enable_alert })
      fetchProducts()
    } catch (error) {
      alert('Error al cambiar alerta')
    }
  }

  const getStockStatus = (p) => {
    if (p.stock_quantity === 0) return 'no_stock'
    if (p.enable_alert && p.min_stock_alert != null && p.stock_quantity <= p.min_stock_alert) return 'low_stock'
    return 'normal'
  }

  const filtered = products.filter(p => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase())
    const matchType = !typeFilter || p.product_type === typeFilter
    const matchStock = !stockFilter || getStockStatus(p) === stockFilter
    return matchSearch && matchType && matchStock
  })

  const getTypeColor = (type) => typeConfig[type]?.color || '#666'
  const getTypeLabel = (type) => typeConfig[type]?.label || type

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Buscar producto..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 250 }} />
        <FormControl size="small" sx={{ width: 160 }}>
          <InputLabel>Tipo</InputLabel>
          <Select value={typeFilter} label="Tipo" onChange={(e) => setTypeFilter(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(typeConfig).map(([key, cfg]) => (
              <MenuItem key={key} value={key}>{cfg.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ width: 160 }}>
          <InputLabel>Stock</InputLabel>
          <Select value={stockFilter} label="Stock" onChange={(e) => setStockFilter(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="no_stock">Sin stock</MenuItem>
            <MenuItem value="low_stock">Stock bajo</MenuItem>
            <MenuItem value="normal">Normal</MenuItem>
          </Select>
        </FormControl>
        <Button
          variant="outlined"
          startIcon={<Trash size={16} />}
          onClick={openWasteModal}
          sx={{ ml: 'auto', borderColor: '#c8453a', color: '#c8453a', '&:hover': { borderColor: '#a8352b', bgcolor: '#fdecea' } }}
        >
          Registrar Merma
        </Button>
      </Box>

      {wasteList.length > 0 && (
        <Paper sx={{ p: 1.5, bgcolor: '#fff8f8' }}>
          <Typography variant="caption" sx={{ fontWeight: 600, color: '#c8453a', display: 'block', mb: 0.5 }}>
            Merma registrada hoy ({wasteList.length})
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {wasteList.map((w) => (
              <Chip
                key={w.id}
                size="small"
                label={`${w.product_name || 'Producto'} · ${w.quantity} · ${w.reason_display || wasteReasonLabels[w.reason] || w.reason}`}
                sx={{ fontSize: 11, height: 22 }}
              />
            ))}
          </Box>
        </Paper>
      )}

      {filtered.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Package size={32} color="#ccc" />
          <Typography color="text.secondary" sx={{ mt: 1 }}>No hay productos en el inventario</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {filtered.map((p) => (
            <Grid item xs={12} sm={6} md={4} lg={2.4} key={p.id}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderLeft: 4, borderColor: getTypeColor(p.product_type), '&:hover': { boxShadow: 4 } }}>
                <CardContent sx={{ flexGrow: 1, pb: 1, px: 1.5, pt: 1.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2, fontSize: 13 }}>{p.name}</Typography>
                    <Chip label={getTypeLabel(p.product_type)} size="small" sx={{ bgcolor: getTypeColor(p.product_type), color: '#fff', fontWeight: 600, fontSize: 10, height: 20 }} />
                  </Box>

                  {p.sku && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>{p.sku}</Typography>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                    <Package size={16} color="#666" />
                    <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 20 }}>{p.stock_quantity}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: 13 }}>{p.unit}</Typography>
                    <IconButton
                      size="small"
                      onClick={() => handleToggleAlert(p)}
                      sx={{ p: 0.3, ml: 'auto' }}
                      title={p.enable_alert ? 'Desactivar alerta' : 'Activar alerta'}
                    >
                      {p.enable_alert ? <Bell size={16} color="#f28c28" weight="fill" /> : <BellSlash size={16} color="#999" />}
                    </IconButton>
                  </Box>

                  {p.enable_alert && p.stock_quantity === 0 && (
                    <Chip label="Sin stock" size="small" color="error" sx={{ height: 20, fontSize: 10, mt: 0.5, fontWeight: 600 }} />
                  )}
                  {p.enable_alert && p.stock_quantity > 0 && p.min_stock_alert != null && p.stock_quantity <= p.min_stock_alert && (
                    <Chip label={`⚠ Stock bajo (mín: ${p.min_stock_alert})`} size="small" sx={{ height: 20, fontSize: 10, mt: 0.5, fontWeight: 600, bgcolor: '#fff3cd', color: '#856404' }} />
                  )}
                  {!p.enable_alert && p.stock_quantity > 0 && (p.min_stock_alert == null || p.stock_quantity > p.min_stock_alert) && (
                    <Chip label="Normal" size="small" color="success" sx={{ height: 20, fontSize: 10, mt: 0.5, fontWeight: 600 }} />
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={wasteOpen} onClose={() => setWasteOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Registrar Merma</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Producto</InputLabel>
            <Select
              value={wasteForm.product_id}
              label="Producto"
              onChange={(e) => setWasteForm({ ...wasteForm, product_id: e.target.value })}
            >
              {products.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} (stock: {p.stock_quantity} {p.unit || ''})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="Cantidad"
            type="number"
            inputProps={{ min: 0, step: 'any' }}
            value={wasteForm.quantity}
            onChange={(e) => setWasteForm({ ...wasteForm, quantity: e.target.value })}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>Motivo</InputLabel>
            <Select
              value={wasteForm.reason}
              label="Motivo"
              onChange={(e) => setWasteForm({ ...wasteForm, reason: e.target.value })}
            >
              {Object.entries(wasteReasonLabels).map(([key, label]) => (
                <MenuItem key={key} value={key}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="Notas (opcional)"
            multiline
            rows={2}
            value={wasteForm.notes}
            onChange={(e) => setWasteForm({ ...wasteForm, notes: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWasteOpen(false)}>Cancelar</Button>
          <Button
            variant="contained"
            disabled={wasteSaving}
            onClick={handleWasteSubmit}
            sx={{ bgcolor: '#c8453a', '&:hover': { bgcolor: '#a8352b' } }}
          >
            {wasteSaving ? 'Guardando...' : 'Registrar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Inventory
