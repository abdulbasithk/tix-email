import axios from 'axios';

// The backend is proxied through Vite server (/api/v1 -> localhost:3003/api/v1)
// or we can fall back to the absolute URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || '/api/v1',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Automatically handle unauthorized errors by redirecting to login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('admin_token');
      sessionStorage.removeItem('admin_token');
      // Only redirect if we are not already on the login page
      if (!window.location.pathname.endsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
