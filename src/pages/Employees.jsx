import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Chip, CircularProgress, Backdrop } from '@mui/material'
import { Plus, Pencil, Trash, Pause, Play } from '@phosphor-icons/react'
import api from '../services/api'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { useAuth } from '../context/AuthContext'

const Employees = () => {
  const { user } = useAuth()
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ username: '', full_name: '', password: '' })
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState(null)
  const [loadingAction, setLoadingAction] = useState(false)

  useEffect(() => {
    fetchEmployees()
  }, [])

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/users/')
      setEmployees(response.data.filter(u => u.role === 'EMPLOYEE'))
    } catch (error) {
      console.error('Error fetching employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoadingAction(true)
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, form)
      } else {
        await api.post('/users/', { ...form, role: 'EMPLOYEE', tenant_id: user.tenant_id })
      }
      setOpen(false)
      setEditing(null)
      setForm({ username: '', full_name: '', password: '' })
      fetchEmployees()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    } finally {
      setLoadingAction(false)
    }
  }

  const handleToggleStatus = async (id, currentStatus) => {
    setLoadingAction(true)
    try {
      const action = currentStatus ? 'desactivar' : 'activar'
      await api.patch(`/users/${action}/${id}`)
      fetchEmployees()
    } catch (error) {
      alert('Error al cambiar estado')
    } finally {
      setLoadingAction(false)
    }
  }

  const confirmDelete = async () => {
    setLoadingAction(true)
    try {
      await api.delete(`/users/${selectedEmployee?.id}`)
      setOpenConfirmDelete(false)
      fetchEmployees()
    } catch (error) {
      alert('Error al eliminar')
    } finally {
      setLoadingAction(false)
    }
  }

  const filtered = employees.filter(e => 
    e.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    e.username?.toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Buscar empleado..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 300 }}
        />
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>
          Nuevo Empleado
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Usuario</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Nombre</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((emp) => (
              <TableRow key={emp.id} hover>
                <TableCell>{emp.username}</TableCell>
                <TableCell>{emp.full_name}</TableCell>
                <TableCell>
                  <Chip 
                    label={emp.is_active ? 'Activo' : 'Inactivo'} 
                    color={emp.is_active ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => { setEditing(emp); setForm(emp); setOpen(true) }}>
                    <Pencil size={18} />
                  </IconButton>
                  <IconButton size="small" onClick={() => handleToggleStatus(emp.id, emp.is_active)}>
                    {emp.is_active ? <Pause size={18} /> : <Play size={18} />}
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => { setSelectedEmployee(emp); setOpenConfirmDelete(true) }}>
                    <Trash size={18} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4 }}>No hay empleados</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => { setOpen(false); setEditing(null); setForm({ username: '', full_name: '', password: '' }) }} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Editar Empleado' : 'Nuevo Empleado'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Usuario" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} margin="normal" disabled={!!editing} />
          <TextField fullWidth label="Nombre Completo" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} margin="normal" />
          {!editing && (
            <TextField fullWidth label="Contraseña" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} margin="normal" />
          )}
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
        title="Eliminar Empleado"
        message={`¿Estás seguro de que deseas eliminar al empleado "${selectedEmployee?.full_name}"? Esta acción no se puede deshacer.`}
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

export default Employees