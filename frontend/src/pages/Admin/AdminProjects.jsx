import { useState, useEffect } from 'react'
import { getAdminProjects, deleteAdminProject } from '../../api/admin'
import { FiSearch, FiTrash2, FiFolder, FiRefreshCw, FiExternalLink } from 'react-icons/fi'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function AdminProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [langFilter, setLangFilter] = useState('all')

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const res = await getAdminProjects()
      setProjects(res.data.results || res.data.projects || res.data || [])
    } catch {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (project) => {
    if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return
    try {
      await deleteAdminProject(project._id || project.id)
      setProjects(projects.filter((p) => (p._id || p.id) !== (project._id || project.id)))
      toast.success('Project deleted')
    } catch {
      toast.error('Failed to delete project')
    }
  }

  const languages = ['all', ...new Set(projects.map((p) => p.language).filter(Boolean))]

  const filtered = projects.filter((p) => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase())
    const matchLang = langFilter === 'all' || p.language === langFilter
    return matchSearch && matchLang
  })

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h2>Project Management</h2>
        <button className="btn btn--secondary btn--sm" onClick={fetchProjects}>
          <FiRefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="admin-page__controls">
        <div className="admin-search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
        >
          {languages.map((lang) => (
            <option key={lang} value={lang}>{lang === 'all' ? 'All Languages' : lang}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="page-loading"><div className="spinner" /></div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Owner</th>
                <th>Language</th>
                <th>Files</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((project) => (
                <tr key={project._id || project.id}>
                  <td>
                    <div className="admin-table__project">
                      <FiFolder size={16} />
                      <span>{project.name}</span>
                    </div>
                  </td>
                  <td>{project.owner?.fullName || project.owner?.email || project.user?.fullName || 'Unknown'}</td>
                  <td><span className="badge badge--default">{project.language || 'N/A'}</span></td>
                  <td>{project.filesCount || project.files?.length || 0}</td>
                  <td>{project.createdAt ? format(new Date(project.createdAt), 'MMM d, yyyy') : 'N/A'}</td>
                  <td>
                    <div className="admin-table__actions">
                      <a
                        href={`/workspace/${project._id || project.id}`}
                        className="btn btn--ghost btn--xs"
                        title="Open"
                      >
                        <FiExternalLink size={14} />
                      </a>
                      <button
                        className="btn btn--ghost btn--xs btn--danger"
                        onClick={() => handleDelete(project)}
                        title="Delete"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="admin-table__empty">No projects found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
