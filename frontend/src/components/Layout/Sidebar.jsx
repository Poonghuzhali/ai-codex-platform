import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  FiHome,
  FiCode,
  FiUser,
  FiShield,
  FiLogOut,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi'
import { useState } from 'react'

const navItems = [
  { to: '/dashboard', icon: FiHome, label: 'Dashboard' },
  { to: '/workspace', icon: FiCode, label: 'Workspace' },
  { to: '/profile', icon: FiUser, label: 'Profile' },
]

const adminItems = [
  { to: '/admin', icon: FiShield, label: 'Admin Panel' },
  { to: '/admin/users', icon: FiShield, label: 'Manage Users' },
  { to: '/admin/projects', icon: FiShield, label: 'Manage Projects' },
  { to: '/admin/ai-stats', icon: FiShield, label: 'AI Statistics' },
]

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <FiCode size={24} />
          </div>
          {!collapsed && <span className="sidebar__brand-text">AI CodeX</span>}
        </div>
        <button className="sidebar__toggle" onClick={onToggle}>
          {collapsed ? <FiChevronRight size={18} /> : <FiChevronLeft size={18} />}
        </button>
      </div>

      <nav className="sidebar__nav">
        <div className="sidebar__section">
          {!collapsed && <span className="sidebar__section-title">Navigation</span>}
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={20} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </div>

        {user?.role === 'admin' && (
          <div className="sidebar__section">
            {!collapsed && <span className="sidebar__section-title">Administration</span>}
            {adminItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin'}
                className={({ isActive }) =>
                  `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <item.icon size={20} />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user">
          <div className="sidebar__avatar">
            {user?.fullName?.charAt(0).toUpperCase() || user?.firstName?.charAt(0).toUpperCase() || 'U'}
          </div>
          {!collapsed && (
            <div className="sidebar__user-info">
              <span className="sidebar__user-name">{user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}</span>
              <span className="sidebar__user-role">{user?.role || 'user'}</span>
            </div>
          )}
        </div>
        <button
          className="sidebar__logout"
          onClick={handleLogout}
          title="Logout"
        >
          <FiLogOut size={20} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
