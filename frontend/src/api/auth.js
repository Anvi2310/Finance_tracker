import client from './client.js';
export const login    = d => client.post('/auth/login', d);
export const register = d => client.post('/auth/register', d);
export const getMe    = () => client.get('/auth/me');
export const updateProfile = d => client.put('/auth/profile', d);
