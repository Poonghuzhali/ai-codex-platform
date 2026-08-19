import api from './axios'

export const getComments = (projectId) => api.get('/collaboration/comments/', { params: { project: projectId } })
export const addComment = (projectId, data) => api.post('/collaboration/comments/', { ...data, project: projectId })
export const getReviews = (projectId) => api.get('/collaboration/reviews/', { params: { project: projectId } })
export const createReview = (projectId, data) => api.post('/collaboration/reviews/', { ...data, project: projectId })
export const getActivity = () => api.get('/collaboration/activities/')
