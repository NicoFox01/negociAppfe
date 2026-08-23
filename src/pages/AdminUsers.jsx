import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Chip, Select, MenuItem, FormControl, InputLabel, CircularProgress } from '@mui/material'
import { Plus, Pencil, Trash, Pause, Play } from '@phosphor-icons/react'
import api from '../services/api'

const AdminUsers = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState({ username: '', full_name: '', role: 'COMPANY', password: '' })

  useEffect(() => { fetchUsers() }, [])

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users/')
      setUsers(response.data)
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      if (editing) {
        await api.put(`/users/${editing.id}`, { full_name: form.full_name, role: form.role })
      } else {
        await api.post('/users/', form)
      }
      setOpen(false)
      setEditing(null)
      setForm({ username: '', full_name: '', role: 'COMPANY', password: '' })
      fetchUsers()
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al guardar')
    }
  }

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const action = currentStatus ? 'desactivar' : 'activar'
      await api.patch(`/users/${action}/${id}`)
      fetchUsers()
    } catch (error) {
      alert('Error al cambiar estado')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return
    try {
      await api.delete(`/users/${id}`)
      fetchUsers()
    } catch (error) {
      alert('Error al eliminar')
    }
  }

  const translateRole = (role) => {
    const map = { ADMIN: 'Administrador', COMPANY: 'Dueño de Empresa', EMPLOYEE: 'Empleado' }
    return map[role] || role
  }

  const filtered = users.filter(u => {
    const matchSearch = u.full_name?.toLowerCase().includes(search.toLowerCase()) || u.username?.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
        <TextField size="small" placeholder="Buscar usuario..." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 250 }} />
        <FormControl size="small" sx={{ width: 200 }}>
          <InputLabel>Rol</InputLabel>
          <Select value={roleFilter} label="Rol" onChange={(e) => setRoleFilter(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="ADMIN">Administrador</MenuItem>
            <MenuItem value="COMPANY">Dueño de Empresa</MenuItem>
            <MenuItem value="EMPLOYEE">Empleado</MenuItem>
          </Select>
        </FormControl>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setOpen(true)}>Nuevo Usuario</Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Usuario</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Nombre</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Rol</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Empresa</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{u.username}</TableCell>
                <TableCell>{u.full_name}</TableCell>
                <TableCell><Chip label={translateRole(u.role)} size="small" /></TableCell>
                <TableCell>{u.tenant_name || '-'}</TableCell>
                <TableCell>
                  <Chip label={u.is_active ? 'Activo' : 'Inactivo'} color={u.is_active ? 'success' : 'default'} size="small" />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => { setEditing(u); setForm(u); setOpen(true) }}><Pencil size={18} /></IconButton>
                  <IconButton size="small" onClick={() => handleToggleStatus(u.id, u.is_active)}>{u.is_active ? <Pause size={18} /> : <Play size={18} />}</IconButton>
                  <IconButton size="small" color="error" onClick={() => handleDelete(u.id)}><Trash size={18} /></IconButton>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No hay usuarios</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => { setOpen(false); setEditing(null); setForm({ username: '', full_name: '', role: 'COMPANY', password: '' }) }} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Editar Usuario' : 'Nuevo Usuario'}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Usuario" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} margin="normal" disabled={!!editing} />
          <TextField fullWidth label="Nombre Completo" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} margin="normal" />
          {!editing && (
            <>
              <FormControl fullWidth margin="normal">
                <InputLabel>Rol</InputLabel>
                <Select value={form.role} label="Rol" onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <MenuItem value="ADMIN">Administrador</MenuItem>
                  <MenuItem value="COMPANY">Dueño de Empresa</MenuItem>
                  <MenuItem value="EMPLOYEE">Empleado</MenuItem>
                </Select>
              </FormControl>
              <TextField fullWidth label="Contraseña" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} margin="normal" />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setOpen(false); setEditing(null) }}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default AdminUsers