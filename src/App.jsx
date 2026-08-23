import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material'
import Layout from './components/Layout/Layout'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import Employees from './pages/Employees'
import Suppliers from './pages/Suppliers'
import Products from './pages/Products'
import Inventory from './pages/Inventory'
import Alerts from './pages/Alerts'
import Production from './pages/Production'
import PurchaseOrders from './pages/PurchaseOrders'
import SupplyRequests from './pages/SupplyRequests'
import SalesChannels from './pages/SalesChannels'
import ChannelPrices from './pages/ChannelPrices'
import Sales from './pages/Sales'
import SalesCancelled from './pages/SalesCancelled'
import SalesAnalysis from './pages/SalesAnalysis'
import Subscription from './pages/Subscription'
import Companies from './pages/Companies'
import AdminUsers from './pages/AdminUsers'
import Payments from './pages/Payments'
import Notifications from './pages/Notifications'
import ProtectedRoute from './components/common/ProtectedRoute'

const theme = createTheme({
  palette: {
    primary: { main: '#f28c28' },
    secondary: { main: '#2fb7b3' },
    error: { main: '#c8453a' },
    background: { default: '#f4f6f8', paper: '#ffffff' },
    text: { primary: '#2e2e2e', secondary: '#7a7a7a' },
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
    h1: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
    h2: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
    h3: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
    h4: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
    h5: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
    h6: { fontFamily: 'Poppins, sans-serif', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', borderRadius: 8, fontWeight: 600 },
      },
    },
  },
})

function App() {
  const token = localStorage.getItem('access_token')
  const isAuthenticated = !!token

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/home" />} />
          <Route path="/forgot-password" element={!isAuthenticated ? <ForgotPassword /> : <Navigate to="/home" />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/products" element={<Products />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/production" element={<Production />} />
              <Route path="/purchase-orders" element={<PurchaseOrders />} />
              <Route path="/supply-requests" element={<SupplyRequests />} />
              <Route path="/sales-channels" element={<SalesChannels />} />
              <Route path="/channel-prices" element={<ChannelPrices />} />
              <Route path="/sales" element={<Sales />} />
              <Route path="/sales/cancelled" element={<SalesCancelled />} />
              <Route path="/sales/analysis" element={<SalesAnalysis />} />
              <Route path="/subscription" element={<Subscription />} />
              <Route path="/companies" element={<Companies />} />
              <Route path="/admin-users" element={<AdminUsers />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>
          </Route>
          
          <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"} />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App