import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, Paper, TextField, Button, Typography, Alert } from '@mui/material'
import api from '../services/api'

const ForgotPassword = () => {
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      await api.post('/auth/recover-password', { username })
      setMessage('Si el usuario existe, se notificó al administrador para restablecer tu contraseña.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Error al procesar la solicitud')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f4f6f8',
        p: 2
      }}
    >
      <Paper
        elevation={3}
        sx={{
          p: 4,
          maxWidth: 400,
          width: '100%',
          borderTop: '4px solid #2fb7b3',
          borderRadius: 3
        }}
      >
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, color: '#2e2e2e', mb: 1 }}>
            Recuperar Contraseña
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Ingresa tu usuario para notificar al administrador.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {message && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}

        {!message && (
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Usuario"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              sx={{ mb: 2 }}
            />
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              sx={{
                background: 'linear-gradient(135deg, #f28c28 0%, #e07a1f 100%)',
                py: 1.5,
                fontWeight: 600
              }}
            >
              {loading ? 'Enviando...' : 'Enviar Instrucciones'}
            </Button>
          </form>
        )}

        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Typography
            component={Link}
            to="/login"
            variant="body2"
            sx={{ color: '#7a7a7a', textDecoration: 'none' }}
          >
            Volver al Login
          </Typography>
        </Box>
      </Paper>
    </Box>
  )
}

export default ForgotPassword