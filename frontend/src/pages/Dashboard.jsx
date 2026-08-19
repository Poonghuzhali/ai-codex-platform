import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDashboardStats } from '../api/auth'
import { getProjects } from '../api/projects'
import { getActivity } from '../api/collaboration'
import {
  FiFolder,
  FiFileText,
  FiCpu,
  FiUsers,
  FiPlus,
  FiCode,
  FiClock,
  FiArrowRight,
} from 'react-icons/fi'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const PIE_COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#bc8cff', '#79c0ff']

const fallbackUsageData = [
  { day: 'Mon', requests: 12 },
  { day: 'Tue', requests: 19 },
  { day: 'Wed', requests: 8 },
  { day: 'Thu', requests: 24 },
  { day: 'Fri', requests: 15 },
  { day: 'Sat', requests: 6 },
  { day: 'Sun', requests: 11 },
]

const fallbackLangData = [
  { name: 'JavaScript', value: 35 },
  { name: 'Python', value: 28 },
  { name: 'TypeScript', value: 18 },
  { name: 'Java', value: 12 },
  { name: 'Go', value: 7 },
]

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ totalProjects: 0, totalFiles: 0, aiRequests: 0, collaborators: 0 })
  const [recentProjects, setRecentProjects] = useState([])
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [statsRes, projectsRes] = await Promise.allSettled([
        getDashboardStats(),
        getProjects({ limit: 6, sort: '-updatedAt' }),
      ])

      if (statsRes.status === 'fulfilled') {
        const data = statsRes.value.data
        setStats({
          totalProjects: data.recent_projects_count || 0,
          totalFiles: data.total_files_count || 0,
          aiRequests: data.ai_requests_count || 0,
          collaborators: data.collaborators_count || 0,
        })
        if (data.recent_activity) {
          setActivities(data.recent_activity)
        }
      }
      if (projectsRes.status === 'fulfilled') {
        const projData = projectsRes.value.data
        setRecentProjects(projData.results || projData.projects || projData || [])
      }

      try {
        const actRes = await getActivity()
        setActivities(actRes.data.results || actRes.data.activities || actRes.data || [])
      } catch {
        setActivities([])
      }
    } catch {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    { label: 'Total Projects', value: stats.totalProjects, icon: FiFolder, color: '#58a6ff' },
    { label: 'Total Files', value: stats.totalFiles, icon: FiFileText, color: '#3fb950' },
    { label: 'AI Requests', value: stats.aiRequests, icon: FiCpu, color: '#bc8cff' },
    { label: 'Collaborators', value: stats.collaborators, icon: FiUsers, color: '#d29922' },
  ]

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="dashboard__welcome">
        <h2>Welcome back, {user?.firstName || user?.fullName?.split(' ')[0] || 'Developer'}</h2>
        <p>Here's an overview of your workspace</p>
      </div>

      <div className="dashboard__stats">
        {statCards.map((card) => (
          <div key={card.label} className="stat-card">
            <div className="stat-card__icon" style={{ backgroundColor: card.color + '20', color: card.color }}>
              <card.icon size={24} />
            </div>
            <div className="stat-card__info">
              <span className="stat-card__value">{card.value}</span>
              <span className="stat-card__label">{card.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard__actions">
        <button className="btn btn--primary" onClick={() => navigate('/workspace')}>
          <FiPlus size={18} />
          New Project
        </button>
        <button className="btn btn--secondary" onClick={() => navigate('/workspace')}>
          <FiCode size={18} />
          AI Code Review
        </button>
      </div>

      <div className="dashboard__grid">
        <div className="dashboard__projects">
          <div className="section-header">
            <h3>Recent Projects</h3>
            <button className="btn btn--ghost btn--sm" onClick={() => navigate('/workspace')}>
              View All <FiArrowRight size={14} />
            </button>
          </div>
          {recentProjects.length === 0 ? (
            <div className="empty-state">
              <FiFolder size={48} />
              <p>No projects yet</p>
              <button className="btn btn--primary btn--sm" onClick={() => navigate('/workspace')}>
                Create your first project
              </button>
            </div>
          ) : (
            <div className="project-grid">
              {recentProjects.map((project) => (
                <div
                  key={project._id || project.id}
                  className="project-card"
                  onClick={() => navigate(`/workspace/${project._id || project.id}`)}
                >
                  <div className="project-card__header">
                    <FiFolder size={20} />
                    <span className="project-card__lang">{project.language || 'Plain Text'}</span>
                  </div>
                  <h4 className="project-card__name">{project.name}</h4>
                  <p className="project-card__desc">{project.description || 'No description'}</p>
                  <div className="project-card__footer">
                    <span className="project-card__files">
                      <FiFileText size={14} /> {project.filesCount || project.files?.length || 0} files
                    </span>
                    <span className="project-card__time">
                      <FiClock size={14} />
                      {project.updatedAt ? format(new Date(project.updatedAt), 'MMM d') : 'N/A'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard__activity">
          <div className="section-header">
            <h3>Recent Activity</h3>
          </div>
          {activities.length === 0 ? (
            <div className="empty-state empty-state--sm">
              <FiClock size={32} />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="activity-timeline">
              {activities.slice(0, 8).map((activity, i) => (
                <div key={activity._id || i} className="activity-item">
                  <div className="activity-item__dot" />
                  <div className="activity-item__content">
                    <p className="activity-item__text">{activity.description || activity.action}</p>
                    <span className="activity-item__time">
                      {activity.createdAt ? format(new Date(activity.createdAt), 'MMM d, h:mm a') : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="dashboard__charts">
        <div className="chart-card">
          <h3 className="chart-card__title">AI Usage This Week</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={fallbackUsageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis dataKey="day" stroke="#8b949e" fontSize={12} />
              <YAxis stroke="#8b949e" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161b22',
                  border: '1px solid #30363d',
                  borderRadius: '8px',
                  color: '#e6edf3',
                }}
              />
              <Line type="monotone" dataKey="requests" stroke="#58a6ff" strokeWidth={2} dot={{ fill: '#58a6ff' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-card__title">Language Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={fallbackLangData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                dataKey="value"
              >
                {fallbackLangData.map((entry, index) => (
                  <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161b22',
                  border: '1px solid #30363d',
                  borderRadius: '8px',
                  color: '#e6edf3',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="chart-legend">
            {fallbackLangData.map((entry, i) => (
              <div key={entry.name} className="chart-legend__item">
                <span className="chart-legend__dot" style={{ backgroundColor: PIE_COLORS[i] }} />
                <span>{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
