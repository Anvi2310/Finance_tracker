/**
 * Calculate a Financial Health Score (0–100) for a user.
 * Factors:
 *  - Savings Ratio (40 pts): savings / income
 *  - Spending Control (30 pts): penalizes overspending categories
 *  - Investment Activity (30 pts): investment spend relative to income
 */
export function calculateHealthScore(transactions) {
  if (!transactions || transactions.length === 0) return { score: 0, breakdown: {} };

  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);

  const expenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const investments = transactions
    .filter(t => t.categoryId === 'cat_investment')
    .reduce((s, t) => s + t.amount, 0);

  if (income === 0) return { score: 0, breakdown: { savings: 0, spending: 0, investment: 0 } };

  // Savings ratio score (0-40)
  const savings = income - expenses;
  const savingsRatio = Math.max(0, savings / income);
  const savingsScore = Math.min(40, Math.round(savingsRatio * 40 * 1.5));

  // Spending control score (0-30) — lower expense/income ratio = better
  const expenseRatio = expenses / income;
  const spendingScore = expenseRatio <= 0.5 ? 30
    : expenseRatio <= 0.7 ? 22
    : expenseRatio <= 0.9 ? 14
    : expenseRatio <= 1.0 ? 6
    : 0;

  // Investment score (0-30)
  const investmentRatio = investments / income;
  const investmentScore = Math.min(30, Math.round(investmentRatio * 30 * 5));

  const score = Math.min(100, savingsScore + spendingScore + investmentScore);

  return {
    score,
    breakdown: {
      savings: savingsScore,
      spending: spendingScore,
      investment: investmentScore
    },
    stats: {
      income,
      expenses,
      investments,
      savings,
      savingsRatio: Math.round(savingsRatio * 100)
    }
  };
}

export function getScoreLabel(score) {
  if (score >= 80) return { label: 'Excellent', color: '#10B981' };
  if (score >= 60) return { label: 'Good', color: '#3B82F6' };
  if (score >= 40) return { label: 'Fair', color: '#F59E0B' };
  return { label: 'Needs Attention', color: '#EF4444' };
}
