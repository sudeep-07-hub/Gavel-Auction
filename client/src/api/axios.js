import axios from 'axios';

const api = axios.create({
  // WARNING: import.meta.env.VITE_API_URL must NOT have a trailing slash (e.g. use "http://localhost:5000/api")
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      // We removed the forced redirect so that public pages (like Home)
      // don't aggressively kick unauthenticated users to the login screen.
      // ProtectedRoute will handle redirects for authenticated-only pages.
    }
    return Promise.reject(error);
  }
);

export default api;
