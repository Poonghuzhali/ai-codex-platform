import api from './axios'

export const getUsers = (params) => api.get('/admin-panel/users/', { params })
export const updateUser = (id, data) => api.put(`/accounts/users/${id}/`, data)
export const deleteUser = (id) => api.delete(`/accounts/users/${id}/`)
export const getAdminProjects = (params) => api.get('/admin-panel/projects/', { params })
export const deleteAdminProject = (id) => api.delete(`/workspace/projects/${id}/`)
export const getAIUsageStats = (params) => api.get('/admin-panel/ai-usage/', { params })
export const getReviewStatistics = () => api.get('/admin-panel/reviews/')
export const getSystemSettings = () => api.get('/admin-panel/settings/')
export const updateSystemSettings = (data) => api.put('/admin-panel/settings/', data)
