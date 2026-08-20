import api from './axios'

export const getComments = (projectId) => api.get('/collaboration/comments/', { params: { project: projectId } })
export const addComment = (projectId, data) => api.post('/collaboration/comments/', { ...data, project: projectId })
export const deleteComment = (commentId) => api.delete(`/collaboration/comments/${commentId}/`)

export const getReviews = (projectId) => api.get('/collaboration/reviews/', { params: { project: projectId } })
export const createReview = (projectId, data) => api.post('/collaboration/reviews/', { ...data, project: projectId })
export const approveReview = (reviewId) => api.post(`/collaboration/reviews/${reviewId}/approve/`)
export const requestChanges = (reviewId, data) => api.post(`/collaboration/reviews/${reviewId}/request_changes/`, data)

export const getMembers = (projectId) => api.get(`/collaboration/projects/${projectId}/members/`)
export const shareProject = (projectId, data) => api.post(`/collaboration/projects/${projectId}/share/`, data)

export const getActivity = (params) => api.get('/collaboration/activities/', { params })
