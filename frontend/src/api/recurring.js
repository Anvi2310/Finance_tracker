import client from './client.js';

export const getRecurringTransactions = () => client.get('/recurring');
export const getRecurringTransaction = (id) => client.get(`/recurring/${id}`);
export const createRecurringTransaction = (data) => client.post('/recurring', data);
export const updateRecurringTransaction = (id, data) => client.put(`/recurring/${id}`, data);
export const deleteRecurringTransaction = (id) => client.delete(`/recurring/${id}`);
export const triggerRecurringTransaction = (id) => client.post(`/recurring/${id}/trigger`);
export const processRecurringTransactions = () => client.post('/recurring/process/all');
