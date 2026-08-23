import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TablePagination, Chip, CircularProgress } from '@mui/material'
import api from '../services/api'

const STATUS_LABELS = {
  CANCELLED: 'Cancelado',
  REJECTED: 'Rechazado'
}

const STATUS_COLORS = {
  CANCELLED: 'error',
  REJECTED: 'error'
}

const SalesCancelled = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [totalCount, setTotalCount] = useState(0)

  useEffect(() => { fetchOrders() }, [page, rowsPerPage])

  const fetchOrders = async () => {
    try {
      const response = await api.get('/sales/clientOrder/cancelled', { params: { skip: page * rowsPerPage, limit: rowsPerPage } })
      setOrders(response.data?.items || [])
      setTotalCount(response.data?.total || 0)
    } catch (error) {
      console.error('Error fetching cancelled sales:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6">Ventas Canceladas / Rechazadas</Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>N° Venta</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Cliente</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Canal</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Total</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Notas</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Fecha</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id} hover>
                <TableCell>#{o.id.slice(0, 8)}</TableCell>
                <TableCell>{o.customer_name || '-'}</TableCell>
                <TableCell>{o.channel_id?.slice(0, 8) || '-'}</TableCell>
                <TableCell>${o.total_amount?.toFixed(2)}</TableCell>
                <TableCell>
                  <Chip label={STATUS_LABELS[o.status]} color={STATUS_COLORS[o.status]} size="small" />
                </TableCell>
                <TableCell>{o.notes || '-'}</TableCell>
                <TableCell>{new Date(o.created_at).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
            {orders.length === 0 && (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}>No hay ventas canceladas o rechazadas</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0) }}
        labelRowsPerPage="Filas por página"
      />
    </Box>
  )
}

export default SalesCancelled