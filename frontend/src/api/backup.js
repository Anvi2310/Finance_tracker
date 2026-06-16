import client from './client.js';

export const getBackups = () => client.get('/backup');
export const getBackup = (id) => client.get(`/backup/${id}`);
export const createBackup = () => client.post('/backup');
export const restoreBackup = (id) => client.post(`/backup/${id}/restore`);
export const deleteBackup = (id) => client.delete(`/backup/${id}`);
