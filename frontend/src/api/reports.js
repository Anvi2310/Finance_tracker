import api from './client.js';

export const reportsAPI = {
  getReport: async (startDate, endDate) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const res = await api.get(`/reports?${params.toString()}`);
    return res;
  }
};
