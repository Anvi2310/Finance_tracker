import client from './client.js';
export const getInsights = () => client.get('/insights');
export const getNetWorth = () => client.get('/insights/networth');
