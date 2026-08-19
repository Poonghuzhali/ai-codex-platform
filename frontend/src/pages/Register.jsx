import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FiCode, FiUser, FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi'
import toast from 'react-hot-toast'

export default function Register() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const updateField = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.firstName || !form.email || !form.password) {
      toast.error('Please fill in all fields')
      return
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    if (!acceptTerms) {
      toast.error('Please accept the terms and conditions')
      return
    }
    setSubmitting(true)
    try {
      await register({
        username: form.email.split('@')[0],
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        password: form.password,
        confirm_password: form.confirmPassword,
      })
      toast.success('Account created successfully!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__header">
          <div className="auth-card__logo">
            <FiCode size={32} />
          </div>
          <h1 className="auth-card__title">AI CodeX</h1>
          <p className="auth-card__subtitle">Create your developer account</p>
        </div>

        <form className="auth-card__form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">First Name</label>
            <div className="form-input-wrapper">
              <FiUser className="form-input-icon" size={18} />
              <input
                type="text"
                className="form-input"
                placeholder="John"
                value={form.firstName}
                onChange={updateField('firstName')}
                autoComplete="given-name"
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
                placeholder="Doe"
                value={form.lastName}
                onChange={updateField('lastName')}
                autoComplete="family-name"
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
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField('email')}
                autoComplete="email"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="form-input-wrapper">
              <FiLock className="form-input-icon" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="At least 6 characters"
                value={form.password}
                onChange={updateField('password')}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="form-input-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <div className="form-input-wrapper">
              <FiLock className="form-input-icon" size={18} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Repeat your password"
                value={form.confirmPassword}
                onChange={updateField('confirmPassword')}
                autoComplete="new-password"
              />
            </div>
          </div>

          <label className="form-checkbox">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
            />
            <span className="form-checkbox-mark" />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="form-link">Terms of Service</Link>
              {' '}and{' '}
              <Link to="/privacy" className="form-link">Privacy Policy</Link>
            </span>
          </label>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={submitting}
          >
            {submitting ? (
              <span className="btn__spinner" />
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="auth-card__footer">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="form-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
