import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getProjects, createProject, deleteProject } from '../api/projects'
import {
  FiPlus,
  FiFolder,
  FiFileText,
  FiClock,
  FiSearch,
  FiGrid,
  FiList,
  FiTrash2,
  FiMoreVertical,
} from 'react-icons/fi'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const LANGUAGES = ['All', 'javascript', 'typescript', 'python', 'java', 'cpp', 'go', 'rust', 'html', 'css', 'sql']

export default function Workspace() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('grid')
  const [search, setSearch] = useState('')
  const [filterLang, setFilterLang] = useState('All')
  const [sortBy, setSortBy] = useState('-updatedAt')
  const [showModal, setShowModal] = useState(false)
  const [newProject, setNewProject] = useState({ name: '', description: '', language: 'javascript' })
  const [creating, setCreating] = useState(false)
  const [activeMenu, setActiveMenu] = useState(null)

  useEffect(() => {
    fetchProjects()
  }, [sortBy])

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const res = await getProjects({ sort: sortBy })
      const data = res.data
      setProjects(data.results || data.projects || data || [])
    } catch {
      toast.error('Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newProject.name.trim()) {
      toast.error('Project name is required')
      return
    }
    setCreating(true)
    try {
      const res = await createProject(newProject)
      toast.success('Project created!')
      setShowModal(false)
      setNewProject({ name: '', description: '', language: 'javascript' })
      const proj = res.data
      navigate(`/workspace/${proj.id || proj._id}`)
    } catch (err) {
      toast.error(err.response?.data?.errors || err.response?.data?.error || 'Failed to create project')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (!confirm('Delete this project?')) return
    try {
      await deleteProject(id)
      setProjects(projects.filter((p) => (p._id || p.id) !== id))
      toast.success('Project deleted')
    } catch {
      toast.error('Failed to delete project')
    }
    setActiveMenu(null)
  }

  const filtered = projects.filter((p) => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchLang = filterLang === 'All' || p.language === filterLang
    return matchSearch && matchLang
  })

  return (
    <div className="workspace">
      <div className="workspace__header">
        <div className="workspace__search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="workspace__controls">
          <select
            className="form-select"
            value={filterLang}
            onChange={(e) => setFilterLang(e.target.value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>{lang}</option>
            ))}
          </select>

          <select
            className="form-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="-updatedAt">Recently Updated</option>
            <option value="updatedAt">Oldest Updated</option>
            <option value="-createdAt">Newest</option>
            <option value="name">Name A-Z</option>
            <option value="-name">Name Z-A</option>
          </select>

          <div className="workspace__view-toggle">
            <button
              className={`view-btn ${viewMode === 'grid' ? 'view-btn--active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              <FiGrid size={18} />
            </button>
            <button
              className={`view-btn ${viewMode === 'list' ? 'view-btn--active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <FiList size={18} />
            </button>
          </div>

          <button className="btn btn--primary" onClick={() => setShowModal(true)}>
            <FiPlus size={18} />
            New Project
          </button>
        </div>
      </div>

      {loading ? (
        <div className="page-loading">
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <FiFolder size={64} />
          <h3>No projects found</h3>
          <p>{search || filterLang !== 'All' ? 'Try adjusting your search or filters' : 'Create your first project to get started'}</p>
          {!search && filterLang === 'All' && (
            <button className="btn btn--primary" onClick={() => setShowModal(true)}>
              <FiPlus size={18} /> Create Project
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="project-grid project-grid--full">
          {filtered.map((project) => (
            <div
              key={project._id || project.id}
              className="project-card"
              onClick={() => navigate(`/workspace/${project._id || project.id}`)}
            >
              <div className="project-card__header">
                <div className="project-card__icon">
                  <FiFolder size={20} />
                </div>
                <div className="project-card__actions">
                  <span className="project-card__lang-badge">{project.language || 'Text'}</span>
                  <button
                    className="project-card__menu-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveMenu(activeMenu === (project._id || project.id) ? null : (project._id || project.id))
                    }}
                  >
                    <FiMoreVertical size={16} />
                  </button>
                </div>
              </div>
              {activeMenu === (project._id || project.id) && (
                <div className="project-card__dropdown">
                  <button
                    className="project-card__dropdown-item project-card__dropdown-item--danger"
                    onClick={(e) => handleDelete(e, project._id || project.id)}
                  >
                    <FiTrash2 size={14} /> Delete
                  </button>
                </div>
              )}
              <h4 className="project-card__name">{project.name}</h4>
              <p className="project-card__desc">{project.description || 'No description'}</p>
              <div className="project-card__footer">
                <span><FiFileText size={14} /> {project.filesCount || project.files?.length || 0}</span>
                <span><FiClock size={14} /> {project.updatedAt ? format(new Date(project.updatedAt), 'MMM d, yyyy') : 'N/A'}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="project-list">
          {filtered.map((project) => (
            <div
              key={project._id || project.id}
              className="project-list__item"
              onClick={() => navigate(`/workspace/${project._id || project.id}`)}
            >
              <div className="project-list__icon">
                <FiFolder size={20} />
              </div>
              <div className="project-list__info">
                <h4>{project.name}</h4>
                <p>{project.description || 'No description'}</p>
              </div>
              <span className="project-list__lang">{project.language || 'Text'}</span>
              <span className="project-list__files"><FiFileText size={14} /> {project.filesCount || project.files?.length || 0}</span>
              <span className="project-list__date"><FiClock size={14} /> {project.updatedAt ? format(new Date(project.updatedAt), 'MMM d, yyyy') : 'N/A'}</span>
              <button
                className="project-list__delete"
                onClick={(e) => handleDelete(e, project._id || project.id)}
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h2>Create New Project</h2>
              <button className="modal__close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal__body" onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Project Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="My Awesome Project"
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  placeholder="Brief description of the project..."
                  rows={3}
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Language</label>
                <select
                  className="form-select"
                  value={newProject.language}
                  onChange={(e) => setNewProject({ ...newProject, language: e.target.value })}
                >
                  {LANGUAGES.filter((l) => l !== 'All').map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--ghost" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={creating}>
                  {creating ? <span className="btn__spinner" /> : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
