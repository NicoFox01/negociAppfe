import { useState, useEffect } from 'react'
import { Box, Paper, Typography, Grid, CircularProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip } from '@mui/material'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { Trophy } from '@phosphor-icons/react'
import api from '../services/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

const CHART_COLORS = ['#2fb7b3', '#f28c28', '#c8453a', '#7a7a7a', '#a855f7', '#22c55e', '#3b82f6', '#ec4899']

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hoy' },
  { value: 'yesterday', label: 'Ayer' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
]

const rankColor = (rank) => {
  if (rank === 1) return { bgcolor: '#f59f00', color: '#fff' }
  if (rank === 2) return { bgcolor: '#9ca3af', color: '#fff' }
  if (rank === 3) return { bgcolor: '#b45309', color: '#fff' }
  return { bgcolor: '#e5e7eb', color: '#374151' }
}

const tooltipTitle = () => 'Local'
const tooltipLabel = (ctx) => `Total vendido: $${ctx.parsed.y.toFixed(2)}`

const SalesAnalysis = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [topPeriod, setTopPeriod] = useState('month')
  const [topChannel, setTopChannel] = useState('')
  const [topProducts, setTopProducts] = useState(null)
  const [topLoading, setTopLoading] = useState(false)

  useEffect(() => { fetchData() }, [])

  useEffect(() => { fetchTopProducts() }, [topPeriod, topChannel])

  const fetchData = async () => {
    try {
      const response = await api.get('/reports/dashboard')
      setData(response.data)
    } catch (error) {
      console.error('Error fetching analysis:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTopProducts = async () => {
    setTopLoading(true)
    try {
      const params = { period: topPeriod, limit: 10 }
      if (topChannel) params.channel_id = topChannel
      const response = await api.get('/reports/top-products', { params })
      setTopProducts(response.data)
    } catch (error) {
      console.error('Error fetching top products:', error)
    } finally {
      setTopLoading(false)
    }
  }

  if (loading) {
    return <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
  }

  const channels = data?.by_channel || []

  const dailyData = {
    labels: channels.map(c => c.channel_name),
    datasets: [{
      label: 'Ventas del día',
      data: channels.map(c => c.today.total),
      backgroundColor: channels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]),
      borderRadius: 4
    }]
  }

  const monthlyData = {
    labels: channels.map(c => c.channel_name),
    datasets: [{
      label: 'Ventas del mes',
      data: channels.map(c => c.month.total),
      backgroundColor: channels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]),
      borderRadius: 4
    }]
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      tooltip: {
        callbacks: {
          title: tooltipTitle,
          label: tooltipLabel
        }
      },
      legend: { display: false }
    },
    scales: {
      x: {
        title: {
          display: true,
          text: 'Canales'
        }
      },
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Total vendido ($)'
        }
      }
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h6">Análisis de Ventas</Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 2 }}>Ventas por Canal — Hoy</Typography>
            <Bar data={dailyData} options={chartOptions} />
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ mb: 2 }}>Ventas por Canal — Mes</Typography>
            <Bar data={monthlyData} options={chartOptions} />
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ mb: 2 }}>Resumen</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">Total Hoy</Typography>
              <Typography variant="h5">${(data?.totals?.today?.total || 0).toFixed(2)}</Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">Total Semana</Typography>
              <Typography variant="h5">${(data?.totals?.week?.total || 0).toFixed(2)}</Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary">Total Mes</Typography>
              <Typography variant="h5">${(data?.totals?.month?.total || 0).toFixed(2)}</Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Trophy size={22} color="#f59f00" />
          <Typography variant="subtitle1">Top Productos Más Vendidos</Typography>
          <Box sx={{ ml: 'auto', display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {PERIOD_OPTIONS.map(opt => (
              <Chip
                key={opt.value}
                label={opt.label}
                size="small"
                clickable
                onClick={() => setTopPeriod(opt.value)}
                sx={topPeriod === opt.value ? { bgcolor: '#2fb7b3', color: '#fff', fontWeight: 600 } : {}}
              />
            ))}
            {(data?.by_channel || []).map(c => (
              <Chip
                key={c.channel_id}
                label={c.channel_name}
                size="small"
                clickable
                onClick={() => setTopChannel(topChannel === c.channel_id ? '' : c.channel_id)}
                sx={topChannel === c.channel_id ? { bgcolor: '#1d7a78', color: '#fff', fontWeight: 600 } : { bgcolor: '#e7f5f5', color: '#1d7a78' }}
              />
            ))}
          </Box>
        </Box>

        {topLoading ? (
          <Box display="flex" justifyContent="center" py={2}><CircularProgress size={24} /></Box>
        ) : (topProducts?.products || []).length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
            Sin ventas en el período seleccionado
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#f8fafc' }}>
                  <TableCell sx={{ fontWeight: 600 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Producto</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Cantidad vendida</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Recaudado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topProducts.products.map((p) => (
                  <TableRow key={p.product_id} hover>
                    <TableCell>
                      <Chip label={p.rank} size="small" sx={{ fontWeight: 700, fontSize: 11, height: 20, ...rankColor(p.rank) }} />
                    </TableCell>
                    <TableCell>{p.product_name}</TableCell>
                    <TableCell align="right">{p.quantity_sold}</TableCell>
                    <TableCell align="right">${p.revenue.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  )
}

export default SalesAnalysis
