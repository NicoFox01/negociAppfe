import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material'
import Swal from 'sweetalert2'

const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', type = 'danger' }) => {
  const handleConfirm = async () => {
    try {
      await onConfirm()
      onClose()
      Swal.fire({
        icon: 'success',
        title: '¡Eliminado!',
        text: message.replace('¿Estás seguro de que deseas eliminar', 'Se eliminó').replace('?', '.'),
        timer: 3000,
        showConfirmButton: false,
        position: 'top-end',
        toast: true
      })
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo completar la acción',
        position: 'top-end',
        toast: true
      })
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Typography>{message}</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{cancelText}</Button>
        <Button 
          variant="contained" 
          color={type === 'danger' ? 'error' : 'primary'}
          onClick={handleConfirm}
        >
          {confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConfirmDialog