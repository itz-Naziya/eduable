import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  getGoogleAuthUrl: async () => {
    const response = await api.get('/auth/google');
    return response.data.auth_url;
  },

  logout: async () => {
    await api.post('/auth/logout');
    localStorage.removeItem('token');
  },
};

// User API
export const userAPI = {
  getMe: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },

  updateAccessibilitySettings: async (settings: any) => {
    const response = await api.put('/users/me/accessibility', settings);
    return response.data;
  },
};

// Notebook API
export const notebookAPI = {
  getNotebooks: async () => {
    const response = await api.get('/notebooks/');
    return response.data;
  },

  createNotebook: async (data: any) => {
    const response = await api.post('/notebooks/', data);
    return response.data;
  },

  getNotebook: async (id: string) => {
    const response = await api.get(`/notebooks/${id}`);
    return response.data;
  },

  updateNotebook: async (id: string, data: any) => {
    const response = await api.put(`/notebooks/${id}`, data);
    return response.data;
  },

  deleteNotebook: async (id: string) => {
    await api.delete(`/notebooks/${id}`);
  },

  uploadDocument: async (notebookId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/notebooks/${notebookId}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  sendMessage: async (notebookId: string, content: string) => {
    const response = await api.post(`/notebooks/${notebookId}/chat`, { content });
    return response.data;
  },

  getChatHistory: async (notebookId: string) => {
    const response = await api.get(`/notebooks/${notebookId}/chat`);
    return response.data;
  },

  summarizeNotebook: async (notebookId: string) => {
    const response = await api.post(`/notebooks/${notebookId}/summarize`);
    return response.data;
  },

  generateStudyQuestions: async (notebookId: string) => {
    const response = await api.post(`/notebooks/${notebookId}/study-questions`);
    return response.data;
  },
};

export default api;