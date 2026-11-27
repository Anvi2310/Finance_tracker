import axios from 'axios';

const adminClient = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'https://finance-tracker-backend-os9p.onrender.com/api') + '/admin',
  headers: { 'Content-Type': 'application/json' }
});

adminClient.interceptors.request.use(config => {
  const token = localStorage.getItem('ft_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminClient.interceptors.response.use(
  res => res.data,
  err => Promise.reject(err.response?.data || { error: 'Network error' })
);

export const adminAPI = {
  login:        (email, password) => adminClient.post('/login', { email, password }),
  getStats:     ()                => adminClient.get('/stats'),
  getUsers:     ()                => adminClient.get('/users'),
  getUserById:  (id)              => adminClient.get(`/users/${id}`),
  toggleUser:   (id)              => adminClient.put(`/users/${id}/toggle`),
  deleteUser:   (id)              => adminClient.delete(`/users/${id}`),
  getHistory:   ()                => adminClient.get('/login-history'),
};
