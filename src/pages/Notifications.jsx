import { useState, useEffect } from 'react'
import { Box, Paper, Typography, List, ListItem, ListItemText, ListItemIcon, Divider, Chip, CircularProgress } from '@mui/material'
import { Bell, Warning, CheckCircle, XCircle } from '@phosphor-icons/react'
import api from '../services/api'

const Notifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchNotifications() }, [])

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications/', { params: { skip: 0, limit: 50 } })
      setNotifications(response.data || [])
    } catch (error) {
      console.error('Error fetching notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const getIcon = (type) => {
    switch (type) {
      case 'STOCK_LOW_ALERT': return <Warning size={24} color="#f28c28" />
      case 'PRODUCTION_COMPLETED': return <CheckCircle size={24} color="#2fb7b3" />
      case 'PRODUCTION_REQUEST': return <CheckCircle size={24} color="#7a7a7a" />
      case 'SALE_CANCELLED':
      case 'SALE_REJECTED':
      case 'PRODUCTION_CANCELLED': return <XCircle size={24} color="#c8453a" />
      default: return <Bell size={24} color="#7a7a7a" />
    }
  }

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px"><CircularProgress /></Box>

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6">Notificaciones</Typography>

      {notifications.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Bell size={48} color="#cbd5e1" />
          <Typography sx={{ mt: 2, color: '#7a7a7a' }}>No hay notificaciones</Typography>
        </Paper>
      ) : (
        <Paper>
          <List>
            {notifications.map((n, idx) => (
              <Box key={n.id || idx}>
                <ListItem>
                  <ListItemIcon>{getIcon(n.type)}</ListItemIcon>
                  <ListItemText
                    primary={n.type}
                    secondary={n.notes || 'Sin detalle'}
                  />
                  <Chip label={n.status} color={n.status === 'PENDING' ? 'warning' : 'default'} size="small" />
                </ListItem>
                {idx < notifications.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  )
}

export default Notifications