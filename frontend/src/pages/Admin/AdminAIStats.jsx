import { useState, useEffect } from 'react'
import { getAIUsageStats } from '../../api/admin'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { FiCpu, FiRefreshCw } from 'react-icons/fi'
import toast from 'react-hot-toast'

const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#f85149', '#bc8cff', '#79c0ff', '#ffa657', '#56d364', '#d2a8ff', '#ff7b72']

const fallbackDaily = [
  { date: '01/01', requests: 45 },
  { date: '01/02', requests: 62 },
  { date: '01/03', requests: 38 },
  { date: '01/04', requests: 71 },
  { date: '01/05', requests: 55 },
  { date: '01/06', requests: 89 },
  { date: '01/07', requests: 73 },
  { date: '01/08', requests: 95 },
  { date: '01/09', requests: 68 },
  { date: '01/10', requests: 82 },
]

const fallbackFeatures = [
  { feature: 'Explain', count: 145 },
  { feature: 'Find Bugs', count: 98 },
  { feature: 'Fix Bugs', count: 76 },
  { feature: 'Optimize', count: 62 },
  { feature: 'Comments', count: 55 },
  { feature: 'Generate', count: 43 },
  { feature: 'Review', count: 38 },
]

const fallbackLanguages = [
  { name: 'JavaScript', value: 35 },
  { name: 'Python', value: 28 },
  { name: 'TypeScript', value: 18 },
  { name: 'Java', value: 10 },
  { name: 'Go', value: 5 },
  { name: 'Other', value: 4 },
]

export default function AdminAIStats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await getAIUsageStats()
      setStats(res.data)
    } catch {
      toast.error('Failed to load AI stats')
    } finally {
      setLoading(false)
    }
  }

  const dailyData = stats?.daily || fallbackDaily
  const featureData = stats?.features || fallbackFeatures
  const langData = stats?.languages || fallbackLanguages
  const totalRequests = stats?.totalRequests || dailyData.reduce((sum, d) => sum + d.requests, 0)

  if (loading) {
    return <div className="page-loading"><div className="spinner" /></div>
  }

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h2><FiCpu size={22} /> AI Usage Statistics</h2>
        <button className="btn btn--secondary btn--sm" onClick={fetchStats}>
          <FiRefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="stats-overview">
        <div className="stat-card">
          <div className="stat-card__icon" style={{ backgroundColor: '#58a6ff20', color: '#58a6ff' }}>
            <FiCpu size={24} />
          </div>
          <div className="stat-card__info">
            <span className="stat-card__value">{totalRequests}</span>
            <span className="stat-card__label">Total AI Requests</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ backgroundColor: '#3fb95020', color: '#3fb950' }}>
            <FiCpu size={24} />
          </div>
          <div className="stat-card__info">
            <span className="stat-card__value">{featureData.length}</span>
            <span className="stat-card__label">Features Used</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon" style={{ backgroundColor: '#bc8cff20', color: '#bc8cff' }}>
            <FiCpu size={24} />
          </div>
          <div className="stat-card__info">
            <span className="stat-card__value">{langData.length}</span>
            <span className="stat-card__label">Languages Analyzed</span>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card chart-card--full">
          <h3 className="chart-card__title">Daily AI Requests</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis dataKey="date" stroke="#8b949e" fontSize={12} />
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
          <h3 className="chart-card__title">Feature Usage</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={featureData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis type="number" stroke="#8b949e" fontSize={12} />
              <YAxis dataKey="feature" type="category" stroke="#8b949e" fontSize={12} width={80} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#161b22',
                  border: '1px solid #30363d',
                  borderRadius: '8px',
                  color: '#e6edf3',
                }}
              />
              <Bar dataKey="count" fill="#58a6ff" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-card__title">Language Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={langData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
                dataKey="value"
              >
                {langData.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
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
            {langData.map((entry, i) => (
              <div key={entry.name} className="chart-legend__item">
                <span className="chart-legend__dot" style={{ backgroundColor: COLORS[i] }} />
                <span>{entry.name} ({entry.value}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
