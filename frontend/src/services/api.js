// frontend/src/services/api.js
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Create axios instance
const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('task_app_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('task_app_refresh_token');
        
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
          refreshToken
        });

        const { accessToken } = response.data.data;
        localStorage.setItem('task_app_access_token', accessToken);

        // Retry the original request
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        localStorage.removeItem('task_app_access_token');
        localStorage.removeItem('task_app_refresh_token');
        
        // Dispatch custom event for auth context to handle
        window.dispatchEvent(new CustomEvent('auth:token-expired'));
        
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    if (error.response?.data?.message) {
      error.message = error.response.data.message;
    }

    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
  getProfile: () => api.get('/auth/me')
};

// Project API calls
export const projectAPI = {
  // Projects
  getProjects: () => api.get('/projects'),
  getProject: (id) => api.get(`/projects/${id}`),
  createProject: (data) => api.post('/projects', data),
  updateProject: (id, data) => api.put(`/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/projects/${id}`),
  
  // Project Members
  getMembers: (projectId) => api.get(`/projects/${projectId}/members`),
  addMember: (projectId, data) => api.post(`/projects/${projectId}/members`, data),
  removeMember: (projectId, memberId) => api.delete(`/projects/${projectId}/members/${memberId}`),
  updateMemberRole: (projectId, memberId, data) => api.put(`/projects/${projectId}/members/${memberId}/role`, data),
  
  // Boards
  getBoards: (projectId) => api.get(`/projects/${projectId}/boards`),
  createBoard: (projectId, data) => api.post(`/projects/${projectId}/boards`, data),
  updateBoard: (projectId, boardId, data) => api.put(`/projects/${projectId}/boards/${boardId}`, data),
  deleteBoard: (projectId, boardId) => api.delete(`/projects/${projectId}/boards/${boardId}`),
  reorderBoards: (projectId, data) => api.put(`/projects/${projectId}/boards/reorder`, data),
  
  // Tasks
  getTasks: (projectId, boardId) => api.get(`/projects/${projectId}/boards/${boardId}/tasks`),
  getTask: (projectId, boardId, taskId) => api.get(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}`),
  createTask: (projectId, boardId, data) => api.post(`/projects/${projectId}/boards/${boardId}/tasks`, data),
  updateTask: (projectId, boardId, taskId, data) => api.put(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}`, data),
  deleteTask: (projectId, boardId, taskId) => api.delete(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}`),
  moveTask: (projectId, boardId, taskId, data) => api.put(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}/move`, data),
  reorderTasks: (projectId, boardId, data) => api.put(`/projects/${projectId}/boards/${boardId}/tasks/reorder`, data),
  
  // Comments
  getComments: (projectId, boardId, taskId) => api.get(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}/comments`),
  addComment: (projectId, boardId, taskId, data) => api.post(`/projects/${projectId}/boards/${boardId}/tasks/${taskId}/comments`, data)
};

// Set auth token method
api.setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export default api;