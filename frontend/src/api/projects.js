import api from './axios'

export const getProjects = (params) => api.get('/workspace/projects/', { params })
export const createProject = (data) => api.post('/workspace/projects/', data)
export const getProject = (id) => api.get(`/workspace/projects/${id}/`)
export const updateProject = (id, data) => api.put(`/workspace/projects/${id}/`, data)
export const deleteProject = (id) => api.delete(`/workspace/projects/${id}/`)
export const getProjectFiles = (projectId) => api.get(`/workspace/projects/${projectId}/files/`)
export const createFile = (projectId, data) => api.post(`/workspace/projects/${projectId}/files/`, data)
export const updateFile = (projectId, fileId, data) => api.put(`/workspace/projects/${projectId}/files/${fileId}/`, data)
export const deleteFile = (projectId, fileId) => api.delete(`/workspace/projects/${projectId}/files/${fileId}/`)
export const downloadProject = (id) => api.get(`/workspace/projects/${id}/download/`, { responseType: 'blob' })
export const uploadFile = (projectId, file) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post(`/workspace/projects/${projectId}/upload/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
export const getVersions = (projectId) => api.get(`/workspace/projects/${projectId}/versions/`)
export const saveVersion = (projectId, data) => api.post(`/workspace/projects/${projectId}/versions/`, data)
export const getVersionDiff = (projectId, version1Id, version2Id) =>
  api.get(`/workspace/projects/${projectId}/versions/diff/`, { params: { version1: version1Id, version2: version2Id } })
