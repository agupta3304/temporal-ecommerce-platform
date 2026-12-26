import api from './api';
export const createOrders1 = (orderRequest) => api.post('/payment/createorder', orderRequest);
export const paymentConfirm = (confirmPaymentRequest) => api.post('/payment/confirmpayment', confirmPaymentRequest);
