import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const adminToken = sessionStorage.getItem('gp_admin_token');
  if (adminToken && config.url?.startsWith('/admin')) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }

  const voterToken = localStorage.getItem('gp_voter_token');
  if (voterToken && (config.url?.startsWith('/public') || config.url?.startsWith('/votes'))) {
    config.headers['x-voter-token'] = voterToken;
  }

  return config;
});

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}
