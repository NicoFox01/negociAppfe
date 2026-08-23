import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Dialog, DialogTitle, DialogContent, DialogActions, IconButton, CircularProgress, Backdrop } from '@mui/material'
import { Plus, Pencil, Trash } from '@phosphor-icons/react'
import api from '../services/api'
import ConfirmDialog from '../components/common/ConfirmDialog'

const Suppliers = () => {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', cbu: '' })
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false)
  const [selectedSupplier, setSelectedSupplier] = useState(null)
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => { fetchSuppliers() }, [])

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers/')
      setSuppliers(response.data)
    } catch (error) {
      console.error('Error fetching suppliers:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoadingAction(true)
    try {
      const data = Object.fromEntries(
        Object.entries(form).filter(([_, v]) => v !== '')
      )
      if (editing) {
        await api.patch(`/suppliers/${editing.id}`, data)
      } else {
        await api.post('/suppliers/', data)
      }
      setOpen(false)
      setEditing(null)
      setForm({ name: '', email: '', phone: '', cbu: '' })
      fetchSuppliers()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    } finally {
      setLoadingAction(false)
    }
  }

  const confirmDelete = async () => {
    setLoadingAction(true)
    try {
      await api.delete(`/suppliers/${selectedSupplier?.id}`)
      setOpenConfirmDelete(false)
      fetchSuppliers()
    } catch (error) {
      alert('Error al eliminar')
    } finally {
      setLoadingAction(false)
    }
  }

  const filtered = suppliers.filter(s => s.name?.toLowerCase().includes(search.toLowerCase()))

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TextField size="small" placeholder="Buscar proveedor..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 300 }} />
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>Nuevo Proveedor</Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Nombre</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Teléfono</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>CBU/Alias</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((s) => (
              <TableRow key={s.id} hover>
                <TableCell>{s.name}</TableCell>
                <TableCell>{s.email || '-'}</TableCell>
                <TableCell>{s.phone || '-'}</TableCell>
                <TableCell>{s.cbu || '-'}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => { setEditing(s); setForm(s); setOpen(true) }}><Pencil size={18} /></IconButton>
                  <IconButton size="small" color="error" onClick={() => { setSelectedSupplier(s); setOpenConfirmDelete(true) }}><Trash size={18} /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}>No hay proveedores</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => { setOpen(false); setEditing(null); setForm({ name: '', email: '', phone: '', cbu: '' }) }} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Nombre / Razón Social" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} margin="normal" />
          <TextField fullWidth label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} margin="normal" />
          <TextField fullWidth label="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} margin="normal" />
          <TextField fullWidth label="CBU / Alias (Opcional)" value={form.cbu} onChange={(e) => setForm({ ...form, cbu: e.target.value })} margin="normal" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpen(false); setEditing(null) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>{editing ? 'Guardar' : 'Crear'}</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={openConfirmDelete}
        onClose={() => setOpenConfirmDelete(false)}
        onConfirm={confirmDelete}
        title="Eliminar Proveedor"
        message={`¿Estás seguro de que deseas eliminar al proveedor "${selectedSupplier?.name}"? Esta acción no se puede deshacer.`}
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

export default Suppliers