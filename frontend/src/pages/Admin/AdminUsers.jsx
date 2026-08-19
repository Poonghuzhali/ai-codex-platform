import { useState, useEffect } from 'react'
import { getUsers, updateUser, deleteUser } from '../../api/admin'
import { FiSearch, FiEdit3, FiTrash2, FiUserCheck, FiUserX, FiRefreshCw } from 'react-icons/fi'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user' })

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const res = await getUsers()
      setUsers(res.data.results || res.data.users || res.data || [])
    } catch {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStatus = async (user) => {
    try {
      await updateUser(user._id || user.id, { isActive: !user.isActive })
      setUsers(users.map((u) => (u._id || u.id) === (user._id || user.id) ? { ...u, isActive: !u.isActive } : u))
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`)
    } catch {
      toast.error('Failed to update user status')
    }
  }

  const handleDeleteUser = async (user) => {
    const displayName = user.fullName || user.firstName || user.email
    if (!confirm(`Delete user "${displayName}"? This cannot be undone.`)) return
    try {
      await deleteUser(user._id || user.id)
      setUsers(users.filter((u) => (u._id || u.id) !== (user._id || user.id)))
      toast.success('User deleted')
    } catch {
      toast.error('Failed to delete user')
    }
  }

  const handleEdit = (user) => {
    setEditingUser(user._id || user.id)
    setEditForm({ firstName: user.firstName || '', lastName: user.lastName || '', email: user.email, role: user.role || 'developer' })
  }

  const handleSaveEdit = async () => {
    try {
      await updateUser(editingUser, editForm)
      setUsers(users.map((u) => (u._id || u.id) === editingUser ? { ...u, ...editForm } : u))
      setEditingUser(null)
      toast.success('User updated')
    } catch {
      toast.error('Failed to update user')
    }
  }

  const getUserDisplayName = (u) => u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email

  const filtered = users.filter((u) => {
    const displayName = getUserDisplayName(u)
    const matchSearch = displayName.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
    const matchRole = roleFilter === 'all' || u.role === roleFilter
    return matchSearch && matchRole
  })

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h2>User Management</h2>
        <button className="btn btn--secondary btn--sm" onClick={fetchUsers}>
          <FiRefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="admin-page__controls">
        <div className="admin-search">
          <FiSearch size={16} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">All Roles</option>
          <option value="admin">Admin</option>
          <option value="user">User</option>
        </select>
      </div>

      {loading ? (
        <div className="page-loading"><div className="spinner" /></div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user._id || user.id}>
                  <td>
                    <div className="admin-table__user">
                      <div className="admin-table__avatar">
                        {getUserDisplayName(user).charAt(0).toUpperCase()}
                      </div>
                      {editingUser === (user._id || user.id) ? (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <input
                            type="text"
                            className="form-input form-input--sm"
                            value={editForm.firstName}
                            onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                            placeholder="First"
                          />
                          <input
                            type="text"
                            className="form-input form-input--sm"
                            value={editForm.lastName}
                            onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                            placeholder="Last"
                          />
                        </div>
                      ) : (
                        <span>{getUserDisplayName(user)}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {editingUser === (user._id || user.id) ? (
                      <input
                        type="email"
                        className="form-input form-input--sm"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      />
                    ) : (
                      user.email
                    )}
                  </td>
                  <td>
                    {editingUser === (user._id || user.id) ? (
                      <select
                        className="form-select form-select--sm"
                        value={editForm.role}
                        onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className={`badge badge--${user.role === 'admin' ? 'warning' : 'default'}`}>
                        {user.role || 'user'}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`badge badge--${user.isActive !== false ? 'success' : 'danger'}`}>
                      {user.isActive !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{user.dateJoined ? format(new Date(user.dateJoined), 'MMM d, yyyy') : 'N/A'}</td>
                  <td>
                    <div className="admin-table__actions">
                      {editingUser === (user._id || user.id) ? (
                        <>
                          <button className="btn btn--primary btn--xs" onClick={handleSaveEdit}>Save</button>
                          <button className="btn btn--ghost btn--xs" onClick={() => setEditingUser(null)}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn--ghost btn--xs" onClick={() => handleEdit(user)} title="Edit">
                            <FiEdit3 size={14} />
                          </button>
                          <button
                            className="btn btn--ghost btn--xs"
                            onClick={() => handleToggleStatus(user)}
                            title={user.isActive !== false ? 'Deactivate' : 'Activate'}
                          >
                            {user.isActive !== false ? <FiUserX size={14} /> : <FiUserCheck size={14} />}
                          </button>
                          <button className="btn btn--ghost btn--xs btn--danger" onClick={() => handleDeleteUser(user)} title="Delete">
                            <FiTrash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="admin-table__empty">No users found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
