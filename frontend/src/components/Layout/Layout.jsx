import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/workspace': 'Workspace',
  '/profile': 'Profile',
  '/admin': 'Admin Panel',
  '/admin/users': 'User Management',
  '/admin/projects': 'Project Management',
  '/admin/ai-stats': 'AI Statistics',
}

export default function Layout({ children, noSidebar = false }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const location = useLocation()

  const title = pageTitles[location.pathname] || 'AI CodeX'

  if (noSidebar) {
    return (
      <div className="layout layout--no-sidebar">
        {children}
      </div>
    )
  }

  return (
    <div className="layout">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className={`layout__main ${sidebarCollapsed ? 'layout__main--expanded' : ''}`}>
        <Header title={title} />
        <main className="layout__content">
          {children}
        </main>
      </div>
    </div>
  )
}
