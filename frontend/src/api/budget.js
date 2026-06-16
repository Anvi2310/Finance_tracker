import client from './client.js';
import { getCategories, getCategoryRules as getCategoryRulesFromCategories, createCategoryRule as addCategoryRuleFromCategories, deleteCategoryRule as deleteCategoryRuleFromCategories } from './categories.js';

export const getBudgetGoals   = ()    => client.get('/budget/goals');
export const addBudgetGoal    = d     => client.post('/budget/goals', d);
export const deleteBudgetGoal = id    => client.delete(`/budget/goals/${id}`);
export const getSavingsGoals  = ()    => client.get('/budget/savings');
export const addSavingsGoal   = d     => client.post('/budget/savings', d);
export const updateSavingsGoal= (id,d)=> client.put(`/budget/savings/${id}`, d);
export const deleteSavingsGoal= id    => client.delete(`/budget/savings/${id}`);

// Re-export categories from categories.js (for backward compatibility)
export { getCategories };
export const getCategoryRules = getCategoryRulesFromCategories;
export const addCategoryRule  = addCategoryRuleFromCategories;
export const deleteCategoryRule= deleteCategoryRuleFromCategories;
