import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers, getAdminProjects, getAIUsageStats } from '../../api/admin'
import {
  FiUsers,
  FiFolder,
  FiCpu,
  FiArrowRight,
  FiBarChart2,
  FiShield,
} from 'react-icons/fi'
import toast from 'react-hot-toast'

export default function AdminPanel() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({ users: 0, projects: 0, aiRequests: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const [usersRes, projectsRes, aiRes] = await Promise.allSettled([
        getUsers({ limit: 1 }),
        getAdminProjects({ limit: 1 }),
        getAIUsageStats(),
      ])
      setStats({
        users: usersRes.status === 'fulfilled' ? (usersRes.value.data.total || usersRes.value.data.users?.length || 0) : 0,
        projects: projectsRes.status === 'fulfilled' ? (projectsRes.value.data.total || projectsRes.value.data.projects?.length || 0) : 0,
        aiRequests: aiRes.status === 'fulfilled' ? (aiRes.value.data.total || 0) : 0,
      })
    } catch {
      toast.error('Failed to load admin stats')
    } finally {
      setLoading(false)
    }
  }

  const cards = [
    { label: 'Total Users', value: stats.users, icon: FiUsers, color: '#58a6ff', path: '/admin/users' },
    { label: 'Total Projects', value: stats.projects, icon: FiFolder, color: '#3fb950', path: '/admin/projects' },
    { label: 'AI Requests', value: stats.aiRequests, icon: FiCpu, color: '#bc8cff', path: '/admin/ai-stats' },
  ]

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="admin-panel">
      <div className="dashboard__welcome">
        <h2><FiShield size={24} /> Admin Panel</h2>
        <p>Manage users, projects, and monitor system usage</p>
      </div>

      <div className="dashboard__stats">
        {cards.map((card) => (
          <div
            key={card.label}
            className="stat-card stat-card--clickable"
            onClick={() => navigate(card.path)}
          >
            <div className="stat-card__icon" style={{ backgroundColor: card.color + '20', color: card.color }}>
              <card.icon size={24} />
            </div>
            <div className="stat-card__info">
              <span className="stat-card__value">{card.value}</span>
              <span className="stat-card__label">{card.label}</span>
            </div>
            <FiArrowRight size={18} className="stat-card__arrow" />
          </div>
        ))}
      </div>

      <div className="admin-grid">
        <div
          className="admin-card"
          onClick={() => navigate('/admin/users')}
        >
          <FiUsers size={32} style={{ color: '#58a6ff' }} />
          <h3>User Management</h3>
          <p>View, edit, and manage all registered users</p>
          <span className="admin-card__link">Manage Users <FiArrowRight size={14} /></span>
        </div>
        <div
          className="admin-card"
          onClick={() => navigate('/admin/projects')}
        >
          <FiFolder size={32} style={{ color: '#3fb950' }} />
          <h3>Project Management</h3>
          <p>Monitor and manage all projects in the system</p>
          <span className="admin-card__link">Manage Projects <FiArrowRight size={14} /></span>
        </div>
        <div
          className="admin-card"
          onClick={() => navigate('/admin/ai-stats')}
        >
          <FiBarChart2 size={32} style={{ color: '#bc8cff' }} />
          <h3>AI Statistics</h3>
          <p>Track AI feature usage and performance metrics</p>
          <span className="admin-card__link">View Statistics <FiArrowRight size={14} /></span>
        </div>
      </div>
    </div>
  )
}
