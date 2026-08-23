import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Button, TextField, Select, MenuItem, FormControl, InputLabel, CircularProgress } from '@mui/material'
import { Check, X, Download } from '@phosphor-icons/react'
import api from '../services/api'

const Payments = () => {
  const [payments, setPayments] = useState([])
  const [tenants, setTenants] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ status: '', tenant: '', period: '' })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [pRes, tRes] = await Promise.all([
        api.get('/payments/pagos'),
        api.get('/tenants/')
      ])
      setPayments(pRes.data || [])
      setTenants(tRes.data || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (id, status) => {
    try {
      const formData = new FormData()
      formData.append('status', status)
      await api.patch(`/payments/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      fetchData()
    } catch (error) {
      alert('Error al verificar pago')
    }
  }

  const filtered = payments.filter(p => {
    if (filter.status && p.status !== filter.status) return false
    if (filter.tenant && p.tenant_id !== filter.tenant) return false
    if (filter.period && !p.payment_period.startsWith(filter.period)) return false
    return true
  })

  const getStatusColor = (status) => {
    const map = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'error' }
    return map[status] || 'default'
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Estado</InputLabel>
          <Select value={filter.status} label="Estado" onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="PENDING">Pendiente</MenuItem>
            <MenuItem value="APPROVED">Aprobado</MenuItem>
            <MenuItem value="REJECTED">Rechazado</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Empresa</InputLabel>
          <Select value={filter.tenant} label="Empresa" onChange={(e) => setFilter({ ...filter, tenant: e.target.value })}>
            <MenuItem value="">Todas</MenuItem>
            {tenants.map(t => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
          </Select>
        </FormControl>
        <TextField size="small" type="month" value={filter.period} onChange={(e) => setFilter({ ...filter, period: e.target.value })} sx={{ width: 150 }} />
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Fecha</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Empresa</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Periodo</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Monto</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Tipo</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Comprobante</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((p) => {
              const tenant = tenants.find(t => t.id === p.tenant_id)
              return (
                <TableRow key={p.id} hover>
                  <TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell>
                  <TableCell>{tenant?.name || p.tenant_id}</TableCell>
                  <TableCell>{p.payment_period}</TableCell>
                  <TableCell>${p.amount}</TableCell>
                  <TableCell>{p.type}</TableCell>
                  <TableCell>
                    {p.proof_url ? <a href={p.proof_url} target="_blank" rel="noopener noreferrer">Ver</a> : '-'}
                  </TableCell>
                  <TableCell><Chip label={p.status} color={getStatusColor(p.status)} size="small" /></TableCell>
                  <TableCell>
                    {p.status === 'PENDING' && (
                      <>
                        <Button size="small" onClick={() => handleVerify(p.id, 'APPROVED')}><Check color="green" /></Button>
                        <Button size="small" onClick={() => handleVerify(p.id, 'REJECTED')}><X color="red" /></Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4 }}>No hay pagos</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}

export default Payments