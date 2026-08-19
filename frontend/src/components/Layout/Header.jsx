import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { FiSearch, FiBell, FiUser, FiLogOut, FiSettings } from 'react-icons/fi'
import { useState, useRef, useEffect } from 'react'

export default function Header({ title }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="header">
      <div className="header__left">
        <h1 className="header__title">{title}</h1>
      </div>

      <div className="header__center">
        <div className="header__search">
          <FiSearch className="header__search-icon" size={16} />
          <input
            type="text"
            placeholder="Search projects, files, or AI features..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="header__search-input"
          />
        </div>
      </div>

      <div className="header__right">
        <button className="header__icon-btn" title="Notifications">
          <FiBell size={20} />
          <span className="header__notification-dot" />
        </button>

        <div className="header__user-menu" ref={dropdownRef}>
          <button
            className="header__avatar-btn"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <div className="header__avatar">
              {user?.fullName?.charAt(0).toUpperCase() || user?.firstName?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span className="header__user-name">{user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}</span>
          </button>

          {dropdownOpen && (
            <div className="header__dropdown">
              <div className="header__dropdown-header">
                <div className="header__dropdown-avatar">
                  {user?.fullName?.charAt(0).toUpperCase() || user?.firstName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div>
                  <div className="header__dropdown-name">{user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}</div>
                  <div className="header__dropdown-email">{user?.email}</div>
                </div>
              </div>
              <div className="header__dropdown-divider" />
              <button
                className="header__dropdown-item"
                onClick={() => {
                  navigate('/profile')
                  setDropdownOpen(false)
                }}
              >
                <FiUser size={16} />
                <span>Profile</span>
              </button>
              <button
                className="header__dropdown-item"
                onClick={() => {
                  navigate('/profile')
                  setDropdownOpen(false)
                }}
              >
                <FiSettings size={16} />
                <span>Settings</span>
              </button>
              <div className="header__dropdown-divider" />
              <button className="header__dropdown-item header__dropdown-item--danger" onClick={handleLogout}>
                <FiLogOut size={16} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
