import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Grid, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Card, CardContent, CardActions, IconButton, Chip, Select, MenuItem, FormControl, InputLabel, CircularProgress, Backdrop } from '@mui/material'
import { Plus, Pencil, Trash, Eye, Barcode } from '@phosphor-icons/react'
import api from '../services/api'
import ConfirmDialog from '../components/common/ConfirmDialog'

const typeConfig = {
  RAW_MATERIAL: { label: 'Materia Prima', color: '#f28c28' },
  PRODUCT_INTERMEDIATE: { label: 'Producto Intermedio', color: '#a855f7' },
  PRODUCT_ELABORATED: { label: 'Producto Elaborado', color: '#2fb7b3' },
  PRODUCT_PURCHASED: { label: 'Producto Comprado', color: '#6366f1' }
}

const Products = () => {
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [form, setForm] = useState({ name: '', sku: '', cost_price: '', unit: 'u', supplier_id: '', product_type: 'RAW_MATERIAL', expiration_date: '' })
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false)
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => { fetchProducts(); fetchSuppliers() }, [])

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

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers/')
      setSuppliers(response.data)
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    }
  }

  const handleSave = async () => {
    setLoadingAction(true)
    try {
      const basePayload = {
        name: form.name,
        unit: form.unit,
        cost_price: parseFloat(form.cost_price) || 0,
        product_type: form.product_type,
        supplier_id: form.supplier_id || undefined,
        ...(form.sku && { sku: form.sku }),
        ...(form.expiration_date && { expiration_date: form.expiration_date }),
      }
      const payload = basePayload
      if (editing) {
        await api.patch(`/products/${editing.id}`, payload)
      } else {
        await api.post('/products/', payload)
      }
      setOpen(false)
      setEditing(null)
      setForm({ name: '', sku: '', cost_price: '', unit: 'u', supplier_id: '', product_type: 'RAW_MATERIAL', expiration_date: '' })
      fetchProducts()
    } catch (error) {
      const detail = error.response?.data?.detail || error.response?.data || 'Error al guardar'
      console.error('Product save error:', detail)
      alert(typeof detail === 'string' ? detail : JSON.stringify(detail))
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDelete = async () => {
    setLoadingAction(true)
    try {
      await api.delete(`/products/${selected?.id}`)
      setOpenConfirmDelete(false)
      setDetailsOpen(false)
      fetchProducts()
    } catch (error) {
      alert('Error al eliminar')
    } finally {
      setLoadingAction(false)
    }
  }

  const getSupplierName = (id) => {
    const s = suppliers.find(s => s.id === id)
    return s?.name || '—'
  }

  const filtered = products.filter(p => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase())
    const matchType = !typeFilter || p.product_type === typeFilter
    return matchSearch && matchType
  })

  const getTypeColor = (type) => typeConfig[type]?.color || '#666'
  const getTypeLabel = (type) => typeConfig[type]?.label || type

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <TextField size="small" placeholder="Buscar producto..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 250 }} />
          <FormControl size="small" sx={{ width: 200 }}>
            <InputLabel>Tipo</InputLabel>
            <Select value={typeFilter} label="Tipo" onChange={(e) => setTypeFilter(e.target.value)}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(typeConfig).map(([key, cfg]) => (
                <MenuItem key={key} value={key}>{cfg.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>Nuevo Producto</Button>
      </Box>

      {filtered.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No hay productos</Typography>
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

                  <Box sx={{ display: 'flex', gap: 1.5, mt: 0.5 }}>
                    {p.product_type !== 'PRODUCT_ELABORATED' && (
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>Costo</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#c8453a', fontSize: 12 }}>${p.cost_price}</Typography>
                      </Box>
                    )}
                    {p.product_type !== 'RAW_MATERIAL' && (
                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>Venta</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#2fb7b3', fontSize: 12 }}>${p.base_price}</Typography>
                      </Box>
                    )}
                    <Box sx={{ ml: 'auto', alignSelf: 'flex-end' }}>
                      <Typography variant="caption" color="text.disabled" sx={{ fontSize: 11, fontWeight: 500 }}>{p.unit}</Typography>
                    </Box>
                  </Box>

                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontSize: 10 }}>
                    {getSupplierName(p.supplier_id)}
                  </Typography>
                </CardContent>

                <CardActions sx={{ justifyContent: 'flex-end', pt: 0, px: 1, pb: 0.5 }}>
                  <IconButton size="small" onClick={() => { setSelected(p); setDetailsOpen(true) }}><Eye size={18} /></IconButton>
                  <IconButton size="small" onClick={() => { setEditing(p); setForm(p); setOpen(true) }}><Pencil size={18} /></IconButton>
                  <IconButton size="small" color="error" onClick={() => { setSelected(p); setOpenConfirmDelete(true) }}><Trash size={18} /></IconButton>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => { setOpen(false); setEditing(null); setForm({ name: '', sku: '', cost_price: '', unit: 'u', supplier_id: '', product_type: 'RAW_MATERIAL', expiration_date: '' }) }} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? 'Editar Producto' : 'Nuevo Producto'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Nombre del Producto" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} margin="normal" />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <TextField fullWidth label="SKU / Código" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} margin="normal" />
            <TextField fullWidth label="Precio Costo" type="number" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} margin="normal" />
          </Box>

          <Box sx={{ display: 'flex', gap: 2 }}>
            <FormControl fullWidth margin="normal">
              <InputLabel>Unidad</InputLabel>
              <Select value={form.unit} label="Unidad" onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                <MenuItem value="u">Unidad (u)</MenuItem>
                <MenuItem value="kg">Kilogramo (kg)</MenuItem>
                <MenuItem value="gr">Gramo (gr)</MenuItem>
                <MenuItem value="l">Litro (l)</MenuItem>
                <MenuItem value="ml">Mililitro (ml)</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth margin="normal">
              <InputLabel>Proveedor</InputLabel>
              <Select value={form.supplier_id} label="Proveedor" onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                <MenuItem value=""><em>Seleccione...</em></MenuItem>
                {suppliers.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <FormControl fullWidth margin="normal">
              <InputLabel>Tipo de Producto</InputLabel>
              <Select value={form.product_type} label="Tipo de Producto" onChange={(e) => setForm({ ...form, product_type: e.target.value })}>
                <MenuItem value="RAW_MATERIAL">Es Materia Prima</MenuItem>
                <MenuItem value="PRODUCT_INTERMEDIATE">Es un Producto Intermedio</MenuItem>
                <MenuItem value="PRODUCT_ELABORATED">Es un Producto Elaborado</MenuItem>
                <MenuItem value="PRODUCT_PURCHASED">Es un Producto Comprado</MenuItem>
              </Select>
            </FormControl>
            <TextField fullWidth label="Vencimiento (Opcional)" type="date" value={form.expiration_date} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })} margin="normal" InputLabelProps={{ shrink: true }} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpen(false); setEditing(null) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>{editing ? 'Guardar' : 'Crear'}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={detailsOpen} onClose={() => setDetailsOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Detalles del Producto</DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">{selected.name}</Typography>
                <Chip label={getTypeLabel(selected.product_type)} size="small" sx={{ bgcolor: getTypeColor(selected.product_type), color: '#fff', fontWeight: 600 }} />
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                <Typography><strong>SKU:</strong> {selected.sku || '-'}</Typography>
                <Typography><strong>Unidad:</strong> {selected.unit}</Typography>
                <Typography><strong>Precio Costo:</strong> <Box component="span" sx={{ color: '#c8453a', fontWeight: 600 }}>${selected.cost_price}</Box></Typography>
                <Typography><strong>Precio Venta:</strong> <Box component="span" sx={{ color: '#2fb7b3', fontWeight: 600 }}>${selected.base_price}</Box></Typography>
                <Typography><strong>Proveedor:</strong> {getSupplierName(selected.supplier_id)}</Typography>
                {selected.expiration_date && <Typography><strong>Vencimiento:</strong> {selected.expiration_date}</Typography>}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={openConfirmDelete}
        onClose={() => setOpenConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Eliminar Producto"
        message={`¿Estás seguro de que deseas eliminar el producto "${selected?.name}"? Esta acción no se puede deshacer.`}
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

export default Products
