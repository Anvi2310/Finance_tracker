import client from './client.js';

// Enhanced getTransactions with search, filter, sort support
export const getTransactions = (filters = {}) => {
  const params = {
    limit: filters.limit || 50,
    offset: filters.offset || 0,
    ...(filters.type && { type: filters.type }),
    ...(filters.categoryId && { categoryId: filters.categoryId }),
    ...(filters.accountId && { accountId: filters.accountId }),
    ...(filters.startDate && { startDate: filters.startDate }),
    ...(filters.endDate && { endDate: filters.endDate }),
    ...(filters.search && { search: filters.search }),
    ...(filters.sortBy && { sortBy: filters.sortBy }),
    ...(filters.sortOrder && { sortOrder: filters.sortOrder }),
  };
  return client.get('/transactions', { params });
};

export const getTransactionsByCategory = (categoryId) => 
  client.get(`/transactions/by-category/${categoryId}`);

export const getSummary = p => client.get('/transactions/summary', { params: p });
export const addTransaction = d => client.post('/transactions', d);
export const updateTransaction = (id, d) => client.put(`/transactions/${id}`, d);
export const deleteTransaction = id => client.delete(`/transactions/${id}`);
export const recategorize = () => client.post('/transactions/recategorize');
export const bulkReassignCategory = (transactionIds, newCategoryId) => 
  client.post('/transactions/bulk-reassign', { transactionIds, newCategoryId });
