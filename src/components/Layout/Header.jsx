import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Bell, User, SignOut, X } from '@phosphor-icons/react'
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Box, Typography, IconButton } from '@mui/material'
import api from '../../services/api'

const pageTitles = {
  '/home': 'Bienvenido',
  '/employees': 'Gestión de Empleados',
  '/suppliers': 'Gestión de Proveedores',
  '/products': 'Gestión de Productos',
  '/inventory': 'Inventario',
  '/alerts': 'Alertas de Stock',
  '/production': 'Producción',
  '/purchase-orders': 'Órdenes de Compra',
  '/supply-requests': 'Solicitudes de Insumos',
  '/sales-channels': 'Canales de Venta',
  '/channel-prices': 'Precios por Canal',
  '/sales': 'Ventas',
  '/sales/cancelled': 'Ventas Rechazadas',
  '/sales/analysis': 'Análisis de Ventas',
  '/subscription': 'Mi Suscripción',
  '/companies': 'Gestión de Empresas',
  '/admin-users': 'Gestión de Usuarios',
  '/payments': 'Pagos & Suscripciones',
  '/notifications': 'Notificaciones',
}

const Header = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get('/users/mi-usuario')
        setUser(response.data)
      } catch (error) {
        console.error('Error fetching user:', error)
      }
    }
    fetchUser()
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('token_type')
    navigate('/login')
  }

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      alert('Las contraseñas no coinciden')
      return
    }
    
    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword
      })
      alert('Contraseña actualizada correctamente')
      setPasswordOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error) {
      alert(error.response?.data?.detail || 'Error al cambiar contraseña')
    }
  }

  const translateRole = (role) => {
    const map = {
      ADMIN: 'Administrador',
      COMPANY: 'Dueño de Empresa',
      EMPLOYEE: 'Empleado',
    }
    return map[role] || role
  }

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center">
        <span className="text-xl font-semibold text-[#2e2e2e]">
          negoci<span className="text-[#2fb7b3]">App</span>
        </span>
      </div>

      <h1 className="text-lg font-medium text-[#2e2e2e] absolute left-1/2 transform -translate-x-1/2">
        {pageTitles[location.pathname] || 'Bienvenido'}
      </h1>

      <div className="flex items-center gap-2">
        <Button
          variant="outlined"
          startIcon={<Bell size={18} />}
          onClick={() => navigate('/notifications')}
          sx={{ 
            borderColor: '#e0e0e0', 
            color: '#2e2e2e',
            fontSize: '0.8rem',
            padding: '0.35rem 0.6rem'
          }}
        >
          Notificaciones
        </Button>

        <Button
          variant="contained"
          startIcon={<User size={18} />}
          onClick={() => setProfileOpen(true)}
          sx={{ 
            backgroundColor: '#f28c28',
            fontSize: '0.8rem',
            padding: '0.35rem 0.6rem'
          }}
        >
          Mi Usuario
        </Button>

        <Button
          variant="outlined"
          startIcon={<SignOut size={18} />}
          onClick={handleLogout}
          sx={{ 
            borderColor: '#e0e0e0', 
            color: '#2e2e2e',
            fontSize: '0.8rem',
            padding: '0.35rem 0.6rem'
          }}
        >
          Salir
        </Button>
      </div>

      {/* Profile Modal */}
      <Dialog open={profileOpen} onClose={() => setProfileOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Mi Usuario
          <IconButton onClick={() => setProfileOpen(false)} size="small">
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mb: 3, p: 2, bgcolor: '#f9fafb', borderRadius: 1, border: '1px solid #e0e0e0' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1, color: '#2fb7b3' }}>
              Mis Datos
            </Typography>
            <Typography><strong>Nombre:</strong> {user?.full_name || '-'}</Typography>
            <Typography><strong>Usuario:</strong> {user?.username || '-'}</Typography>
            <Typography><strong>Rol:</strong> {translateRole(user?.role)}</Typography>
            {user?.role !== 'ADMIN' && (
              <Typography><strong>Empresa:</strong> {user?.tenant_name || 'Mi Empresa'}</Typography>
            )}
          </Box>
          
          <Button 
            variant="outlined" 
            fullWidth 
            onClick={() => {
              setProfileOpen(false)
              setPasswordOpen(true)
            }}
          >
            Cambiar Contraseña
          </Button>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={passwordOpen} onClose={() => setPasswordOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Nueva Contraseña
          <IconButton onClick={() => setPasswordOpen(false)} size="small">
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Contraseña Actual"
            type="password"
            fullWidth
            margin="normal"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <TextField
            label="Nueva Contraseña"
            type="password"
            fullWidth
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <TextField
            label="Confirmar Nueva Contraseña"
            type="password"
            fullWidth
            margin="normal"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPasswordOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleChangePassword}>Confirmar</Button>
        </DialogActions>
      </Dialog>
    </header>
  )
}

export default Header