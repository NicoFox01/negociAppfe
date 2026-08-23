import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import { SquaresFour } from '@phosphor-icons/react'

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen bg-[#f4f6f8]">
      <div className="relative h-full">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="absolute right-[-14px] top-1/2 -translate-y-1/2 w-7 h-7 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center cursor-pointer z-10 hover:bg-gray-50 hover:border-[#2fb7b3] shadow"
        >
          <SquaresFour size={14} />
        </button>
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-[1200px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default Layout