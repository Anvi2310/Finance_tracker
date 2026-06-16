import api from './client.js';

export const notificationsAPI = {
  getNotifications: async () => {
    const res = await api.get('/notifications');
    return res;
  }
};
