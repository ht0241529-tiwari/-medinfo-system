import axios from 'axios';
import { io } from 'socket.io-client';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('medinfo_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally (token expired)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('medinfo_token');
      localStorage.removeItem('medinfo_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  deleteAccount: () => api.delete('/auth/me'),
};

// Bookings
export const bookingsAPI = {
  create: (data) => api.post('/bookings', data),
  getByPharmacy: () => api.get('/bookings/pharmacy'),
  updateStatus: (id, status) => api.patch(`/bookings/${id}/status`, { status }),
  getMyBookings: () => api.get('/bookings/mine'),
};

// Initialize Socket
export const socket = io(import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace('/api', '') : 'http://localhost:5000', {
  autoConnect: false,
});

// Medicines
export const medicinesAPI = {
  search: (name) => api.get('/medicines/search', { params: { name } }),
  getCategories: () => api.get('/medicines/categories'),
  getByCategory: (category) => api.get('/medicines', { params: { category } }),
  getById: (id) => api.get(`/medicines/${id}`),
  getSubstitutes: (id) => api.get(`/medicines/${id}/substitutes`),
};

// Pharmacies
export const pharmaciesAPI = {
  create: (data) => api.post('/pharmacies', data),
  update: (id, data) => api.put(`/pharmacies/${id}`, data),
  getMine: () => api.get('/pharmacies/my'),
  getNearby: (lat, lon, medicine) => api.get('/pharmacies/nearby', { params: { lat, lon, medicine } }),
  getAll: () => api.get('/pharmacies'),
};

// Stock
export const stockAPI = {
  add: (data) => api.post('/stock', data),
  update: (id, data) => api.put(`/stock/${id}`, data),
  delete: (id) => api.delete(`/stock/${id}`),
  getByPharmacy: (pharmacyId) => api.get(`/stock/pharmacy/${pharmacyId}`),
};

// Saved Medicines
export const savedAPI = {
  save: (medicineId) => api.post('/saved', { medicineId }),
  getAll: () => api.get('/saved'),
  unsave: (id) => api.delete(`/saved/${id}`),
  unsaveByMedicine: (medicineId) => api.delete(`/saved/medicine/${medicineId}`),
};

// History
export const historyAPI = {
  getAll: () => api.get('/history'),
  clear: () => api.delete('/history'),
};

export default api;
