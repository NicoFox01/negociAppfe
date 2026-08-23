import { useState, useEffect } from 'react'
import {
  Box, Typography, Button, Card, CardContent, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Select, MenuItem, FormControl, InputLabel,
  IconButton, CircularProgress, Backdrop, Chip, Switch, Divider
} from '@mui/material'
import { Plus, Storefront, Trash, Tag, PencilSimple } from '@phosphor-icons/react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'

const emptyPromoForm = {
  id: null,
  name: '',
  product_id: '',
  discount_type: 'PERCENTAGE',
  discount_value: '',
  start_date: '',
  end_date: ''
}

const ChannelPrices = () => {
  const [channels, setChannels] = useState([])
  const [products, setProducts] = useState([])
  const [pricesMap, setPricesMap] = useState({})
  const [promosMap, setPromosMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadingAction, setLoadingAction] = useState(false)

  const [selectedChannel, setSelectedChannel] = useState(null)
  const [openModal, setOpenModal] = useState(false)

  // Borradores de precio por producto del canal abierto: {product_id: value}
  const [priceDrafts, setPriceDrafts] = useState({})

  const [openPromoForm, setOpenPromoForm] = useState(false)
  const [promoForm, setPromoForm] = useState(emptyPromoForm)

  const { user } = useAuth()
  const isCompany = user?.role === 'COMPANY'

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        api.get('/sales/channels'),
        api.get('/products/')
      ])
      const allChannels = cRes.data || []
      const allProducts = (pRes.data || []).filter(
        p => p.product_type === 'PRODUCT_ELABORATED' || p.product_type === 'PRODUCT_PURCHASED'
      )
      setChannels(allChannels)
      setProducts(allProducts)
      await loadMaps(allChannels, allProducts)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadMaps = async (chs, prods) => {
    const prices = {}
    const promos = {}
    for (const ch of chs) {
      try {
        const [prRes, poRes] = await Promise.all([
          api.get(`/sales/channels/${ch.id}/prices`),
          api.get(`/sales/channels/${ch.id}/promotions`)
        ])
        prices[ch.id] = {}
        for (const p of prRes.data || []) {
          prices[ch.id][p.product_id] = parseFloat(p.price)
        }
        promos[ch.id] = poRes.data || []
      } catch (error) {
        console.error(`Error loading data for channel ${ch.name}:`, error)
        prices[ch.id] = {}
        promos[ch.id] = []
      }
    }
    setPricesMap(prices)
    setPromosMap(promos)
    return { prices, promos }
  }

  const getChannelPrice = (chId, product) => {
    const specific = pricesMap[chId]?.[product.id]
    if (specific != null) return specific
    return product.base_price != null ? parseFloat(product.base_price) : ''
  }

  const handleOpenModal = async (channel) => {
    setSelectedChannel(channel)
    setOpenModal(true)
    const drafts = {}
    for (const p of products) {
      drafts[p.id] = String(getChannelPrice(channel.id, p) ?? '')
    }
    setPriceDrafts(drafts)
  }

  const draftChanged = (productId) => {
    if (!selectedChannel) return false
    const current = getChannelPrice(selectedChannel.id, products.find(p => p.id === productId))
    return String(priceDrafts[productId] ?? '') !== String(current ?? '')
  }

  const handleSavePrices = async () => {
    if (!selectedChannel) return
    const changed = products.filter(p => {
      const v = priceDrafts[p.id]
      return v !== '' && draftChanged(p.id) && !isNaN(parseFloat(v))
    })
    if (changed.length === 0) {
      alert('No hay cambios para guardar')
      return
    }
    setLoadingAction(true)
    try {
      for (const p of changed) {
        await api.post(
          `/sales/channels/${selectedChannel.id}/prices/${p.id}`,
          { price: parseFloat(priceDrafts[p.id]) }
        )
      }
      await refreshChannelData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar precios')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDeletePrice = async (productId) => {
    if (!selectedChannel) return
    if (!window.confirm('¿Quitar el precio específico de este canal? Volverá a usarse el precio base.')) return
    setLoadingAction(true)
    try {
      await api.delete(`/sales/channels/${selectedChannel.id}/prices/${productId}`)
      await refreshChannelData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al quitar')
    } finally {
      setLoadingAction(false)
    }
  }

  const openNewPromo = () => {
    setPromoForm({ ...emptyPromoForm })
    setOpenPromoForm(true)
  }

  const openEditPromo = (promo) => {
    setPromoForm({
      id: promo.id,
      name: promo.name,
      product_id: promo.product_id || '',
      discount_type: promo.discount_type,
      discount_value: String(promo.discount_value),
      start_date: promo.start_date ? promo.start_date.slice(0, 10) : '',
      end_date: promo.end_date ? promo.end_date.slice(0, 10) : ''
    })
    setOpenPromoForm(true)
  }

  const handleSavePromo = async () => {
    if (!promoForm.name.trim() || !promoForm.discount_value) {
      alert('Completá nombre y valor del descuento')
      return
    }
    setLoadingAction(true)
    try {
      const payload = {
        channel_id: selectedChannel.id,
        product_id: promoForm.product_id || null,
        name: promoForm.name.trim(),
        discount_type: promoForm.discount_type,
        discount_value: parseFloat(promoForm.discount_value),
        start_date: promoForm.start_date || null,
        end_date: promoForm.end_date || null,
        is_active: true
      }
      if (promoForm.id) {
        await api.patch(`/sales/channels/${selectedChannel.id}/promotions/${promoForm.id}`, payload)
      } else {
        await api.post(`/sales/channels/${selectedChannel.id}/promotions`, payload)
      }
      setOpenPromoForm(false)
      setPromoForm(emptyPromoForm)
      await refreshChannelData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar la promoción')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleTogglePromo = async (promo) => {
    setLoadingAction(true)
    try {
      await api.patch(`/sales/channels/${selectedChannel.id}/promotions/${promo.id}`, {
        name: promo.name,
        product_id: promo.product_id || null,
        discount_type: promo.discount_type,
        discount_value: parseFloat(promo.discount_value),
        start_date: promo.start_date || null,
        end_date: promo.end_date || null,
        is_active: !promo.is_active
      })
      await refreshChannelData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al actualizar')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDeletePromo = async (promoId) => {
    if (!window.confirm('¿Eliminar esta promoción?')) return
    setLoadingAction(true)
    try {
      await api.delete(`/sales/channels/${selectedChannel.id}/promotions/${promoId}`)
      await refreshChannelData()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al eliminar')
    } finally {
      setLoadingAction(false)
    }
  }

  const refreshChannelData = async () => {
    const { prices } = await loadMaps(channels, products)
    if (selectedChannel) {
      const drafts = {}
      for (const p of products) {
        const specific = prices[selectedChannel.id]?.[p.id]
        const value = specific != null ? specific : (p.base_price != null ? parseFloat(p.base_price) : '')
        drafts[p.id] = String(value ?? '')
      }
      setPriceDrafts(drafts)
    }
  }

  const getCommissionDisplay = (rate) => {
    if (!rate || rate === 0) return '0%'
    return `${(rate * 100).toFixed(1).replace('.0', '')}%`
  }

  const getProductName = (id) => products.find(p => p.id === id)?.name || 'Producto'

  const discountLabel = (promo) =>
    promo.discount_type === 'PERCENTAGE'
      ? `-${parseFloat(promo.discount_value)}%`
      : `-$${parseFloat(promo.discount_value)}`

  const changedCount = selectedChannel ? products.filter(p => draftChanged(p.id)).length : 0

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6">Precios por Canal</Typography>

      <Grid container spacing={2}>
        {channels.map(ch => (
          <Grid item xs={12} sm={6} md={4} key={ch.id}>
            <Card
              sx={{ cursor: 'pointer', height: '100%', '&:hover': { boxShadow: 4 } }}
              onClick={() => handleOpenModal(ch)}
            >
              <CardContent sx={{ py: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Storefront size={20} color="#2fb7b3" />
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>{ch.name}</Typography>
                </Box>
                <Typography variant="body2" sx={{ mt: 1, color: '#f28c28', fontWeight: 600 }}>
                  {getCommissionDisplay(ch.commission_rate)} comisión
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {Object.keys(pricesMap[ch.id] || {}).length} productos con precio propio ·{' '}
                  {(promosMap[ch.id] || []).filter(p => p.is_active).length} promociones activas
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {channels.length === 0 && (
          <Grid item xs={12}>
            <Typography align="center" sx={{ py: 4 }} color="text.secondary">
              Primero creá canales de venta en "Canales de Venta"
            </Typography>
          </Grid>
        )}
      </Grid>

      {/* Modal principal del canal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Storefront size={22} color="#2fb7b3" />
          {selectedChannel?.name}
          {selectedChannel && (
            <Chip label={`${getCommissionDisplay(selectedChannel.commission_rate)} comisión`} size="small" sx={{ ml: 1 }} />
          )}
          {isCompany && (
            <Button
              variant="contained"
              size="small"
              startIcon={<Tag size={16} />}
              onClick={openNewPromo}
              sx={{ ml: 'auto' }}
            >
              Crear Promoción
            </Button>
          )}
        </DialogTitle>

        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Promociones del canal */}
          {(promosMap[selectedChannel?.id] || []).length > 0 && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Promociones</Typography>
              {(promosMap[selectedChannel.id] || []).map(promo => (
                <Box
                  key={promo.id}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 1, py: 0.75, px: 1,
                    borderRadius: 1, bgcolor: '#fafafa', mb: 0.5, flexWrap: 'wrap'
                  }}
                >
                  <Chip
                    label={discountLabel(promo)}
                    size="small"
                    sx={{ bgcolor: promo.is_active ? '#2fb7b3' : '#ccc', color: '#fff', fontWeight: 700, minWidth: 64 }}
                  />
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{promo.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {promo.product_id ? getProductName(promo.product_id) : 'Todo el canal'}
                      {promo.end_date && ` · hasta ${new Date(promo.end_date).toLocaleDateString()}`}
                    </Typography>
                  </Box>
                  <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
                    <Switch size="small" checked={!!promo.is_active} onChange={() => handleTogglePromo(promo)} disabled={!isCompany} />
                    <IconButton size="small" onClick={() => openEditPromo(promo)} title="Editar"><PencilSimple size={16} /></IconButton>
                    <IconButton size="small" onClick={() => handleDeletePromo(promo.id)} title="Eliminar"><Trash size={16} /></IconButton>
                  </Box>
                </Box>
              ))}
              <Divider sx={{ mt: 1 }} />
            </Box>
          )}

          {/* Todos los productos con precios */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2">Todos los productos ({products.length})</Typography>
              {isCompany && (
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleSavePrices}
                  disabled={changedCount === 0}
                  sx={{ ml: 'auto' }}
                >
                  Guardar cambios{changedCount > 0 ? ` (${changedCount})` : ''}
                </Button>
              )}
            </Box>
            <TableContainer sx={{ maxHeight: 380, border: '1px solid #eee', borderRadius: 1 }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Producto</TableCell>
                    <TableCell sx={{ fontWeight: 600, width: 140 }} align="right">Precio</TableCell>
                    <TableCell sx={{ width: 60 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.map(p => {
                    const hasSpecific = pricesMap[selectedChannel?.id]?.[p.id] != null
                    const dirty = draftChanged(p.id)
                    return (
                      <TableRow key={p.id} hover>
                        <TableCell>
                          {p.name}
                          {!hasSpecific && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                              usa precio base
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <TextField
                            type="number"
                            size="small"
                            fullWidth
                            inputProps={{ min: 0, step: 'any' }}
                            disabled={!isCompany}
                            value={priceDrafts[p.id] ?? ''}
                            onChange={e => setPriceDrafts({ ...priceDrafts, [p.id]: e.target.value })}
                            sx={dirty ? { '& .MuiOutlinedInput-root': { fieldset: { borderColor: '#f28c28' } } } : {}}
                          />
                        </TableCell>
                        <TableCell>
                          {hasSpecific && (
                            <IconButton size="small" onClick={() => handleDeletePrice(p.id)} title="Quitar precio específico">
                              <Trash size={16} />
                            </IconButton>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {products.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                        No hay productos vendibles (elaborados o comprados)
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Typography variant="caption" color="text.secondary">
              Los productos sin precio propio usan su precio base. El borde naranja marca cambios sin guardar.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenModal(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      {/* Modal crear/editar promoción */}
      <Dialog open={openPromoForm} onClose={() => setOpenPromoForm(false)} maxWidth="xs" fullWidth>
        <DialogTitle>{promoForm.id ? 'Editar Promoción' : 'Nueva Promoción'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Nombre"
            size="small"
            value={promoForm.name}
            onChange={e => setPromoForm({ ...promoForm, name: e.target.value })}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>Aplica a</InputLabel>
            <Select
              value={promoForm.product_id}
              label="Aplica a"
              onChange={e => setPromoForm({ ...promoForm, product_id: e.target.value })}
            >
              <MenuItem value="">Todo el canal</MenuItem>
              {products.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <FormControl size="small" sx={{ width: 130 }}>
              <InputLabel>Tipo</InputLabel>
              <Select
                value={promoForm.discount_type}
                label="Tipo"
                onChange={e => setPromoForm({ ...promoForm, discount_type: e.target.value })}
              >
                <MenuItem value="PERCENTAGE">Porcentaje (%)</MenuItem>
                <MenuItem value="FIXED_AMOUNT">Monto fijo ($)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label={promoForm.discount_type === 'PERCENTAGE' ? 'Descuento %' : 'Descuento $'}
              type="number"
              size="small"
              fullWidth
              inputProps={{ min: 0, step: 'any' }}
              value={promoForm.discount_value}
              onChange={e => setPromoForm({ ...promoForm, discount_value: e.target.value })}
            />
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              label="Desde"
              type="date"
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={promoForm.start_date}
              onChange={e => setPromoForm({ ...promoForm, start_date: e.target.value })}
            />
            <TextField
              label="Hasta"
              type="date"
              size="small"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={promoForm.end_date}
              onChange={e => setPromoForm({ ...promoForm, end_date: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenPromoForm(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSavePromo} disabled={loadingAction}>
            {promoForm.id ? 'Actualizar' : 'Crear'}
          </Button>
        </DialogActions>
      </Dialog>

      <Backdrop open={loadingAction} sx={{ zIndex: 9999, color: '#fff' }}>
        <CircularProgress color="inherit" />
      </Backdrop>
    </Box>
  )
}

export default ChannelPrices
