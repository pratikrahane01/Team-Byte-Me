import axios from 'axios';

axios.defaults.headers.post['Content-Type'] = 'application/json; charset=utf-8';

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const API_URL = 'http://localhost:8001/api';

export const api = {
  // Authentication
  login: async (credentials) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, credentials);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Login failed');
    }
  },

  signup: async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/auth/signup`, userData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.detail || 'Signup failed');
    }
  },

  // Projects
  getProjects: async () => {
    try {
      const response = await axios.get(`${API_URL}/projects/`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch projects', error);
      return [];
    }
  },

  getDashboardStats: async () => {
    try {
      const response = await axios.get(`${API_URL}/projects/stats`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch dashboard stats', error);
      return null;
    }
  },

  getDashboard: async () => {
    try {
      const response = await axios.get(`${API_URL}/projects/dashboard`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch dashboard', error);
      return null;
    }
  },

  getProjectById: async (projectId) => {
    try {
      const response = await axios.get(`${API_URL}/projects/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch project', error);
      throw error;
    }
  },

  importProject: async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axios.post(`${API_URL}/projects/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      console.error('Failed to import project', error);
      throw error;
    }
  },

  saveProject: async (projectData) => {
    try {
      const response = await axios.post(`${API_URL}/projects/`, projectData);
      return response.data;
    } catch (error) {
      console.error('Failed to save project', error);
      throw error;
    }
  },

  updateProject: async (projectId, updates) => {
    try {
      const response = await axios.put(`${API_URL}/projects/${projectId}`, updates);
      return response.data;
    } catch (error) {
      console.error('Failed to update project', error);
      throw error;
    }
  },

  deleteProject: async (projectId) => {
    try {
      const response = await axios.delete(`${API_URL}/projects/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to delete project', error);
      throw error;
    }
  },

  // Core AI Generation
  generateApp: async (payload) => {
    try {
      const response = await axios.post(`${API_URL}/studio/generate-app?t=${Date.now()}`, payload, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to generate app', error);
      throw error;
    }
  },

  regenerateComponent: async (componentName, instruction) => {
    try {
      const response = await axios.post(`${API_URL}/studio/regenerate-component`, { componentName, instruction });
      return response.data;
    } catch (error) {
      console.error('Failed to regenerate component', error);
      throw error;
    }
  },

  fixCode: async (code, errorMsg) => {
    try {
      const response = await axios.post(`${API_URL}/studio/fix-code`, { code, error: errorMsg });
      return response.data;
    } catch (err) {
      console.error('Failed to fix code', err);
      throw err;
    }
  },

  // Templates
  getTemplates: async () => {
    try {
      const response = await axios.get(`${API_URL}/templates/`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch templates', error);
      return [];
    }
  },

  // Settings
  getSettings: async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch settings', error);
      return null;
    }
  },

  updateSettings: async (settingsData) => {
    try {
      const response = await axios.post(`${API_URL}/settings/`, settingsData);
      return response.data;
    } catch (error) {
      console.error('Failed to update settings', error);
      throw error;
    }
  },

  // Version Control
  getVersions: async () => {
    try {
      const response = await axios.get(`${API_URL}/versions/`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch versions', error);
      return [];
    }
  },

  createBranch: async (name) => {
    try {
      const response = await axios.post(`${API_URL}/versions/branch`, { name });
      return response.data;
    } catch (error) {
      console.error('Failed to create branch', error);
      throw error;
    }
  },

  revertCommit: async (commitId) => {
    try {
      const response = await axios.post(`${API_URL}/versions/revert`, { commitId });
      return response.data;
    } catch (error) {
      console.error('Failed to revert commit', error);
      throw error;
    }
  }
};
