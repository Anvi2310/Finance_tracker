import client from './client.js';

const getCategories = async () => {
  const response = await client.get('/categories');
  // Flatten system and custom categories into a single array for backward compatibility
  return [...(response.system || []), ...(response.custom || [])];
};

const getCategoriesGrouped = async () => client.get('/categories');

const getCategoryById = async (id) => client.get(`/categories/${id}`);

export { getCategories, getCategoriesGrouped, getCategoryById };
export const createCategory = (data) => client.post('/categories', data);
export const updateCategory = (id, data) => client.put(`/categories/${id}`, data);
export const deleteCategory = (id) => client.delete(`/categories/${id}`);
export const getCategoryRules = () => client.get('/categories/rules');
export const getCategoryRulesByCategoryId = (id) => client.get(`/categories/${id}/rules`);
export const createCategoryRule = (data) => client.post('/categories/rules', data);
export const updateCategoryRule = (id, data) => client.put(`/categories/rules/${id}`, data);
export const deleteCategoryRule = (id) => client.delete(`/categories/rules/${id}`);
