import { db } from '../config/db.js';

/**
 * Auto-categorize a transaction description.
 * Priority: user-defined rules > global rules.
 * @param {string} description
 * @param {string} userId
 * @returns {string} categoryId
 */
export function categorize(description, userId) {
  if (!description) return 'cat_other';

  const desc = description.toLowerCase().trim();
  const rules = db.data.categoryRules;

  // User-specific rules first (higher priority)
  const userRules = rules.filter(r => r.userId === userId);
  for (const rule of userRules) {
    if (desc.includes(rule.keyword.toLowerCase())) {
      return rule.categoryId;
    }
  }

  // Global rules
  const globalRules = rules.filter(r => r.userId === null);
  for (const rule of globalRules) {
    if (desc.includes(rule.keyword.toLowerCase())) {
      return rule.categoryId;
    }
  }

  return 'cat_other';
}
