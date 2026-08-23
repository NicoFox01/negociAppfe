import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Paper, Typography, Button, CircularProgress } from '@mui/material'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Warning, ChartBar, CreditCard, ArrowRight } from '@phosphor-icons/react'
import api from '../services/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement)

const Home = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stockAlerts, setStockAlerts] = useState([])
  const [salesData, setSalesData] = useState(null)
  const [revenueData, setRevenueData] = useState(null)
  const [subscription, setSubscription] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const userRes = await api.get('/users/mi-usuario')
      setUser(userRes.data)

      if (userRes.data.role === 'COMPANY' || userRes.data.role === 'EMPLOYEE') {
        const productsRes = await api.get('/products/')
        const products = productsRes.data || []
        const alerts = products.filter(p => p.enable_alert && p.min_stock_alert != null && (p.stock_quantity === 0 || p.stock_quantity <= p.min_stock_alert))
        const sorted = alerts.sort((a, b) => {
          if (a.stock_quantity === 0 && b.stock_quantity !== 0) return -1
          if (a.stock_quantity !== 0 && b.stock_quantity === 0) return 1
          return (a.stock_quantity / a.min_stock_alert) - (b.stock_quantity / b.min_stock_alert)
        })
        setStockAlerts(sorted)

        const requests = [
          api.get('/reports/dashboard'),
          api.get('/reports/revenue-by-payment-method')
        ]
        if (userRes.data.role === 'COMPANY') {
          requests.push(api.get('/tenants/subscription-status'))
        }
        const [salesRes, revenueRes, ...rest] = await Promise.all(requests)
        if (salesRes.data) setSalesData(salesRes.data)
        if (revenueRes.data) setRevenueData(revenueRes.data)
        if (rest[0]?.data) setSubscription(rest[0].data)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const translateRole = (role) => {
    const map = { ADMIN: 'Administrador', COMPANY: 'Dueño de Empresa', EMPLOYEE: 'Empleado' }
    return map[role] || role
  }

  const salesChartData = {
    labels: salesData?.by_channel?.map(c => c.channel_name) || [],
    datasets: [{
      label: 'Ventas de hoy',
      data: salesData?.by_channel?.map(c => c.today?.total ?? 0) || [],
      backgroundColor: '#2fb7b3',
      borderRadius: 4
    }]
  }

  const revenueChartData = {
    labels: revenueData?.by_method?.map(m => m.method_display || m.method) || [],
    datasets: [{
      data: revenueData?.by_method?.map(m => m.today?.total ?? 0) || [],
      backgroundColor: ['#2fb7b3', '#f28c28', '#c8453a', '#7a7a7a'],
      borderWidth: 0
    }]
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )
  }

  const firstName = user?.full_name?.split(' ')[0] || user?.username || 'Usuario'

  const subscriptionBanner = (() => {
    if (!subscription || subscription.status === 'ACTIVE') return null
    const endDate = subscription.subscription_end
      ? new Date(subscription.subscription_end + 'T12:00:00').toLocaleDateString('es-AR')
      : null
    if (subscription.status === 'EXPIRED') {
      return {
        bg: '#fdecea',
        border: '#c8453a',
        color: '#8b221b',
        text: `Tu suscripción venció${endDate ? ` el ${endDate}` : ''}. ${subscription.can_use_grace ? 'Podés activar el período de gracia desde Suscripción.' : 'Renová para seguir usando la plataforma.'}`
      }
    }
    return {
      bg: '#fff3cd',
      border: '#f59f00',
      color: '#856404',
      text: `URGENTE: Tu suscripción vence el ${endDate}. Falta${subscription.days_remaining === 1 ? '' : 'n'} ${subscription.days_remaining} día${subscription.days_remaining === 1 ? '' : 's'}.`
    }
  })()

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {subscriptionBanner && (
        <Paper sx={{ p: 1.5, bgcolor: subscriptionBanner.bg, borderLeft: 5, borderColor: subscriptionBanner.border }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: subscriptionBanner.color }}>
            {subscriptionBanner.text}
          </Typography>
        </Paper>
      )}
      {/* Stats Grid */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
        {/* Stock Alerts Widget */}
        <Paper sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Warning size={20} color="#f59f00" />
              Alerta de Stock
            </Typography>
            <Button size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/alerts')}>
              Ver
            </Button>
          </Box>
          <Box sx={{ fontSize: '0.85rem' }}>
            {stockAlerts.length > 0 ? (
              <>
                {(() => {
                  const noStock = stockAlerts.filter(a => a.stock_quantity === 0)
                  const lowStock = stockAlerts.filter(a => a.stock_quantity > 0)
                  return (
                    <>
                      {noStock.length > 0 && (
                        <>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#d32f2f', display: 'block', mt: 0.5 }}>
                            Sin stock ({noStock.length})
                          </Typography>
                          {noStock.slice(0, 5).map((a, idx) => (
                            <Box key={`ns-${idx}`} sx={{ py: 0.3, display: 'flex', justifyContent: 'space-between', pl: 1 }}>
                              <Typography variant="body2">{a.name}</Typography>
                              <Typography variant="body2" sx={{ color: '#d32f2f', fontWeight: 600 }}>0 {a.unit}</Typography>
                            </Box>
                          ))}
                        </>
                      )}
                      {lowStock.length > 0 && (
                        <>
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#ed6c02', display: 'block', mt: 0.5 }}>
                            Stock bajo ({lowStock.length})
                          </Typography>
                          {lowStock.slice(0, 5).map((a, idx) => (
                            <Box key={`ls-${idx}`} sx={{ py: 0.3, display: 'flex', justifyContent: 'space-between', pl: 1 }}>
                              <Typography variant="body2">{a.name}</Typography>
                              <Typography variant="body2" sx={{ color: '#ed6c02', fontWeight: 600 }}>{a.stock_quantity}/{a.min_stock_alert} {a.unit}</Typography>
                            </Box>
                          ))}
                        </>
                      )}
                    </>
                  )
                })()}
              </>
            ) : (
              <Typography color="text.secondary">Sin alertas</Typography>
            )}
          </Box>
        </Paper>

        {/* Sales by Channel Chart */}
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <ChartBar size={20} color="#2fb7b3" />
            Ventas por Canal
          </Typography>
          <Box sx={{ height: 160 }}>
            <Bar
              data={salesChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
              }}
            />
          </Box>
        </Paper>

        {/* Sales Detail Table */}
        <Paper sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle1">Detalle</Typography>
            <Button size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/sales/analysis')}>
              Histórico
            </Button>
          </Box>
          <Box sx={{ maxHeight: 180, overflowY: 'auto' }}>
            <table style={{ width: '100%', fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.5rem' }}>Canal</th>
                  <th style={{ textAlign: 'right', padding: '0.5rem' }}>HOY</th>
                  <th style={{ textAlign: 'right', padding: '0.5rem' }}>SEMANA</th>
                </tr>
              </thead>
              <tbody>
                {salesData?.by_channel?.map((c, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '0.5rem' }}>{c.channel_name}</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem' }}>${c.today?.total ?? 0}</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem' }}>${c.week?.total ?? 0}</td>
                  </tr>
                )) || (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '0.5rem' }}>Sin datos</td>
                  </tr>
                )}
              </tbody>
            </table>
          </Box>
        </Paper>

        {/* Coming Soon */}
        <Paper sx={{ p: 2, minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography color="text.secondary">Próximamente</Typography>
          </Box>
        </Paper>

        {/* Revenue by Payment Method Chart */}
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <CreditCard size={20} color="#8b5cf6" />
            Cobro por Método
          </Typography>
          <Box sx={{ height: 160, display: 'flex', justifyContent: 'center' }}>
            <Doughnut
              data={revenueChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'right' } }
              }}
            />
          </Box>
        </Paper>

        {/* Revenue Detail Table */}
        <Paper sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle1">Detalle</Typography>
            <Button size="small" endIcon={<ArrowRight size={14} />} onClick={() => navigate('/sales/analysis')}>
              Histórico
            </Button>
          </Box>
          <Box sx={{ maxHeight: 180, overflowY: 'auto' }}>
            <table style={{ width: '100%', fontSize: '0.8rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.5rem' }}>Método</th>
                  <th style={{ textAlign: 'right', padding: '0.5rem' }}>HOY</th>
                  <th style={{ textAlign: 'right', padding: '0.5rem' }}>SEMANA</th>
                </tr>
              </thead>
              <tbody>
                {revenueData?.by_method?.map((m, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '0.5rem' }}>{m.method_display || m.method}</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem' }}>${m.today?.total ?? 0}</td>
                    <td style={{ textAlign: 'right', padding: '0.5rem' }}>${m.week?.total ?? 0}</td>
                  </tr>
                )) || (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', padding: '0.5rem' }}>Sin datos</td>
                  </tr>
                )}
              </tbody>
            </table>
          </Box>
        </Paper>
      </Box>
    </Box>
  )
}

export default Home