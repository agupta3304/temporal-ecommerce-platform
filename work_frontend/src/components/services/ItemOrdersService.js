import api from './api';
export const getOrders = () => api.get('/orders/mine');
export const getAdminOrders = () => api.get('/orders/admin/all');
export const cancelOrder = (id) => api.post(`/orders/${id}/cancel`);
export const getOrdersById = (id) => api.get(`/orders/${id}`);
