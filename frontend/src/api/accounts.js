import client from './client.js';

export const getAccounts = () => client.get('/accounts');
export const getAccount = (id) => client.get(`/accounts/${id}`);
export const createAccount = (data) => client.post('/accounts', data);
export const updateAccount = (id, data) => client.put(`/accounts/${id}`, data);
export const deleteAccount = (id) => client.delete(`/accounts/${id}`);
export const getAccountBalance = (id) => client.get(`/accounts/${id}/balance`);
