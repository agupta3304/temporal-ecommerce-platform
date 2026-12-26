import api from './api';
export const getOrdersDetailsForOrder = (orderId) => api.get(`/orderdetails/order/${orderId}`);
export const getAllOrderDetailsForAdmin = () => api.get('/orderdetails/admin/all');
// This API intentionally exposes order details as read-only. It has no create/update/delete endpoints.
