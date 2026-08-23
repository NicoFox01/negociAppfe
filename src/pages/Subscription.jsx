import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Grid, CircularProgress } from '@mui/material'
import api from '../services/api'

const Subscription = () => {
  const [subscription, setSubscription] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [subRes, payRes] = await Promise.all([
        api.get('/tenants/mi-empresa'),
        api.get('/payments/mis-pagos')
      ])
      setSubscription(subRes.data)
      setPayments(payRes.data || [])
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getPlanLabel = (plan) => {
    const map = { FREE_TRIAL_1_MONTH: 'Prueba Gratis', FREE_FOREVER: 'Gratis Forever', PAID_MONTHLY: 'Pago Mensual', PAID_YEARLY: 'Pago Anual' }
    return map[plan] || plan
  }

  const getStatusColor = (status) => {
    const map = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'error' }
    return map[status] || 'default'
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h6">Mi Suscripción</Typography>

      {subscription && (
        <Paper sx={{ p: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">Plan Actual</Typography>
              <Typography variant="h5" sx={{ color: '#2fb7b3' }}>{getPlanLabel(subscription.plan_type)}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">Estado</Typography>
              <Chip label={subscription.is_active ? 'Activa' : 'Inactiva'} color={subscription.is_active ? 'success' : 'error'} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">Fin</Typography>
              <Typography>{subscription.subscription_end ? new Date(subscription.subscription_end).toLocaleDateString() : 'N/A'}</Typography>
            </Grid>
          </Grid>
        </Paper>
      )}

      <Typography variant="h6">Historial de Pagos</Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: '#f8fafc' }}>
              <TableCell sx={{ fontWeight: 600 }}>Fecha</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Periodo</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Monto</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Tipo</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Estado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {payments.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell>
                <TableCell>{p.payment_period}</TableCell>
                <TableCell>${p.amount}</TableCell>
                <TableCell>{p.type}</TableCell>
                <TableCell><Chip label={p.status} color={getStatusColor(p.status)} size="small" /></TableCell>
              </TableRow>
            ))}
            {payments.length === 0 && (
              <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}>No hay pagos</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}

export default Subscription