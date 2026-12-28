import api from './api';
const BASE = '/item';
const BASE1 = '/home/item';

export const getHomeItems = () => api.get(BASE1);
export const getHomeItemImages = (itemId) => api.get(`${BASE1}/${itemId}/images`);
export const getItems = () => api.get(BASE);
export const getItemById = (id) => api.get(`${BASE}/${id}`);
export const createItem = (item) => api.post(BASE, item);
export const updateItem = (id, item) => api.put(`${BASE}/${id}`, item);
export const deleteItem = (id) => api.delete(`${BASE}/${id}`);

export const getItemImages = (itemId) => api.get(`${BASE}/${itemId}/images`);
export const uploadItemImage = (itemId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`${BASE}/${itemId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const deleteItemImage = (imageId) => api.delete(`${BASE}/images/${imageId}`);
export const setPrimaryItemImage = (imageId) => api.put(`${BASE}/images/${imageId}/primary`);
export const getProductImageUrl = (image) => image ? `${api.defaults.baseURL}${image.imageUrl}` : '';
