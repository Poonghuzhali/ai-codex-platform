import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { updateProfile, changePassword } from '../api/auth'
import {
  FiUser,
  FiMail,
  FiLock,
  FiSave,
  FiCamera,
  FiActivity,
  FiClock,
  FiFolder,
  FiCpu,
} from 'react-icons/fi'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', email: '', bio: '', phone: '', githubUrl: '', linkedinUrl: '' })
  const [passwordForm, setPasswordForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const [saving, setSaving] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    if (user) {
      setProfileForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        bio: user.bio || '',
        phone: user.phone || '',
        githubUrl: user.githubUrl || '',
        linkedinUrl: user.linkedinUrl || '',
      })
    }
  }, [user])

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    if (!profileForm.firstName.trim()) {
      toast.error('First name is required')
      return
    }
    setSaving(true)
    try {
      const res = await updateProfile(profileForm)
      updateUser(res.data.user || { ...user, ...profileForm })
      toast.success('Profile updated!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (!passwordForm.oldPassword || !passwordForm.newPassword) {
      toast.error('Please fill in all fields')
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    setChangingPassword(true)
    try {
      await changePassword({
        old_password: passwordForm.oldPassword,
        new_password: passwordForm.newPassword,
      })
      setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Password changed successfully!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar">
          <div className="profile-avatar__circle">
            {user?.fullName?.charAt(0).toUpperCase() || user?.firstName?.charAt(0).toUpperCase() || 'U'}
          </div>
          <button className="profile-avatar__edit" title="Change avatar">
            <FiCamera size={16} />
          </button>
        </div>
        <div className="profile-header__info">
          <h2>{user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'}</h2>
          <p>{user?.email}</p>
          <div className="profile-header__meta">
            <span><FiActivity size={14} /> Role: {user?.role || 'developer'}</span>
            <span><FiClock size={14} /> Joined: {user?.dateJoined ? format(new Date(user.dateJoined), 'MMM d, yyyy') : 'N/A'}</span>
          </div>
        </div>
      </div>

      <div className="profile-tabs">
        <button
          className={`profile-tab ${activeTab === 'profile' ? 'profile-tab--active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <FiUser size={16} /> Personal Info
        </button>
        <button
          className={`profile-tab ${activeTab === 'password' ? 'profile-tab--active' : ''}`}
          onClick={() => setActiveTab('password')}
        >
          <FiLock size={16} /> Change Password
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'profile' && (
          <form className="profile-form" onSubmit={handleProfileUpdate}>
            <div className="form-group">
              <label className="form-label">First Name</label>
              <div className="form-input-wrapper">
                <FiUser className="form-input-icon" size={18} />
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.firstName}
                  onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <div className="form-input-wrapper">
                <FiUser className="form-input-icon" size={18} />
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.lastName}
                  onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="form-input-wrapper">
                <FiMail className="form-input-icon" size={18} />
                <input
                  type="email"
                  className="form-input"
                  value={profileForm.email}
                  disabled
                />
              </div>
            </div>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? <span className="btn__spinner" /> : <><FiSave size={16} /> Save Changes</>}
            </button>
          </form>
        )}

        {activeTab === 'password' && (
          <form className="profile-form" onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <div className="form-input-wrapper">
                <FiLock className="form-input-icon" size={18} />
                <input
                  type="password"
                  className="form-input"
                  placeholder="Enter current password"
                  value={passwordForm.oldPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <div className="form-input-wrapper">
                <FiLock className="form-input-icon" size={18} />
                <input
                  type="password"
                  className="form-input"
                  placeholder="At least 6 characters"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <div className="form-input-wrapper">
                <FiLock className="form-input-icon" size={18} />
                <input
                  type="password"
                  className="form-input"
                  placeholder="Repeat new password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn--primary" disabled={changingPassword}>
              {changingPassword ? <span className="btn__spinner" /> : <><FiLock size={16} /> Change Password</>}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
