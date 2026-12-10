import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
export const ASSET_BASE_URL = import.meta.env.VITE_ASSET_URL || 'http://localhost:5001';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('borrowbuddy_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function resolveImageSrc(imageUrl) {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${ASSET_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

export default api;
