import api from './api';
const BASE = '/item';
const BASE1 = '/home/item';
export const getHomeItems = () => api.get(BASE1);
export const getItems = () => api.get(BASE);
export const getItemById = (id) => api.get(`${BASE}/${id}`);
export const createItem = (item) => api.post(BASE, item);
export const updateItem = (id, item) => api.put(`${BASE}/${id}`, item);
export const deleteItem = (id) => api.delete(`${BASE}/${id}`);
