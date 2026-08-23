import { NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  SquaresFour,
  Buildings,
  Users,
  Money,
  UsersThree,
  Truck,
  Package,
  Barcode,
  Warning,
  Factory,
  Files,
  Storefront,
  Tag,
  CurrencyDollar,
  XCircle,
  ChartBar,
  Receipt,
  Bell
} from '@phosphor-icons/react'
import api from '../../services/api'

const Sidebar = ({ collapsed, onToggle }) => {
  const location = useLocation()
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get('/users/mi-usuario')
        setUser(response.data)
        setRole(response.data.role)
      } catch (error) {
        console.error('Error fetching user:', error)
      }
    }
    fetchUser()
  }, [])

  const isActive = (path) => location.pathname === path

  const navItemClass = (path) => 
    `flex items-center justify-center gap-1 px-1 py-2 rounded-lg transition-colors text-xs ${
      isActive(path) 
        ? 'bg-[#e8f8f7] text-[#2fb7b3] font-medium' 
        : 'text-[#2e2e2e] hover:bg-[#f0f2f4]'
    }`

  const renderNav = () => {
    if (role === 'ADMIN') {
      return (
        <>
          <NavLink to="/companies" className={navItemClass('/companies')}>
            <Buildings size={16} />
            {!collapsed && <span>Empresas</span>}
          </NavLink>
          <NavLink to="/admin-users" className={navItemClass('/admin-users')}>
            <Users size={16} />
            {!collapsed && <span>Usuarios</span>}
          </NavLink>
          <NavLink to="/payments" className={navItemClass('/payments')}>
            <Money size={16} />
            {!collapsed && <span>Pagos</span>}
          </NavLink>
        </>
      )
    }

    if (role === 'COMPANY') {
      return (
        <>
          <NavLink to="/employees" className={navItemClass('/employees')}>
            <UsersThree size={16} />
            {!collapsed && <span>Empleados</span>}
          </NavLink>
          <NavLink to="/suppliers" className={navItemClass('/suppliers')}>
            <Truck size={16} />
            {!collapsed && <span>Proveedores</span>}
          </NavLink>
          <NavLink to="/products" className={navItemClass('/products')}>
            <Package size={16} />
            {!collapsed && <span>Productos</span>}
          </NavLink>
          <NavLink to="/inventory" className={navItemClass('/inventory')}>
            <Barcode size={16} />
            {!collapsed && <span>Stock</span>}
          </NavLink>
          <NavLink to="/alerts" className={navItemClass('/alerts')}>
            <Warning size={16} />
            {!collapsed && <span>Alertas</span>}
          </NavLink>
          <NavLink to="/production" className={navItemClass('/production')}>
            <Factory size={16} />
            {!collapsed && <span>Producción</span>}
          </NavLink>
          <NavLink to="/purchase-orders" className={navItemClass('/purchase-orders')}>
            <Truck size={16} />
            {!collapsed && <span>Órdenes</span>}
          </NavLink>
          <NavLink to="/supply-requests" className={navItemClass('/supply-requests')}>
            <Files size={16} />
            {!collapsed && <span>Solicitudes</span>}
          </NavLink>
          <NavLink to="/sales-channels" className={navItemClass('/sales-channels')}>
            <Storefront size={16} />
            {!collapsed && <span>Canales</span>}
          </NavLink>
          <NavLink to="/channel-prices" className={navItemClass('/channel-prices')}>
            <Tag size={16} />
            {!collapsed && <span>Precios</span>}
          </NavLink>
          <NavLink to="/sales" className={navItemClass('/sales')}>
            <CurrencyDollar size={16} />
            {!collapsed && <span>Ventas</span>}
          </NavLink>
          <NavLink to="/sales/cancelled" className={navItemClass('/sales/cancelled')}>
            <XCircle size={16} />
            {!collapsed && <span>Rechazos</span>}
          </NavLink>
          <NavLink to="/sales/analysis" className={navItemClass('/sales/analysis')}>
            <ChartBar size={16} />
            {!collapsed && <span>Análisis</span>}
          </NavLink>
          <NavLink to="/subscription" className={navItemClass('/subscription')}>
            <Receipt size={16} />
            {!collapsed && <span>Suscripción</span>}
          </NavLink>
        </>
      )
    }

    if (role === 'EMPLOYEE') {
      return (
        <>
          <NavLink to="/inventory" className={navItemClass('/inventory')}>
            <Barcode size={16} />
            {!collapsed && <span>Stock</span>}
          </NavLink>
          <NavLink to="/alerts" className={navItemClass('/alerts')}>
            <Warning size={16} />
            {!collapsed && <span>Alertas</span>}
          </NavLink>
          <NavLink to="/supply-requests" className={navItemClass('/supply-requests')}>
            <Files size={16} />
            {!collapsed && <span>Solicitudes</span>}
          </NavLink>
          <NavLink to="/purchase-orders" className={navItemClass('/purchase-orders')}>
            <Truck size={16} />
            {!collapsed && <span>Órdenes</span>}
          </NavLink>
          <NavLink to="/production" className={navItemClass('/production')}>
            <Factory size={16} />
            {!collapsed && <span>Producción</span>}
          </NavLink>
          <NavLink to="/sales" className={navItemClass('/sales')}>
            <CurrencyDollar size={16} />
            {!collapsed && <span>Ventas</span>}
          </NavLink>
        </>
      )
    }

    return null
  }

  return (
    <aside className={`bg-white border-r border-gray-200 flex flex-col h-full transition-all duration-300 ${collapsed ? 'w-[70px]' : 'w-[195px]'}`}>
      <nav className="flex-1 overflow-y-auto px-2 pb-4 pt-4">
        <NavLink to="/home" className={navItemClass('/home')}>
          <SquaresFour size={16} />
          {!collapsed && <span>Inicio</span>}
        </NavLink>
        
        {renderNav()}

        <NavLink to="/notifications" className={navItemClass('/notifications')}>
          <Bell size={16} />
          {!collapsed && <span>Notificaciones</span>}
        </NavLink>
      </nav>
    </aside>
  )
}

export default Sidebar