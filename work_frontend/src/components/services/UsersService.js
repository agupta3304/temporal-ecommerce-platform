import api from './api';
export const userLogin = (email, password) => api.post('/auth/login', { email, password });
export const createUsers = (user) => api.post('/auth/signup', user);
export const getCurrentUser = () => api.get('/users/me');
