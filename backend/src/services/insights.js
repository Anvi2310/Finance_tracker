/**
 * Generate smart financial recommendations based on transaction history.
 */
export function generateRecommendations(transactions, healthScore) {
  const recommendations = [];

  if (!transactions || transactions.length === 0) {
    return [{ type: 'info', message: 'Add transactions to get personalized recommendations.' }];
  }

  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const investments = transactions.filter(t => t.categoryId === 'cat_investment').reduce((s, t) => s + t.amount, 0);

  // Group expenses by category
  const byCategory = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + t.amount;
  });

  // Savings check
  if (income > 0 && (income - expenses) / income < 0.2) {
    recommendations.push({
      type: 'warning',
      icon: '⚠️',
      title: 'Low Savings Rate',
      message: `You're saving less than 20% of income. Try to reduce discretionary expenses.`
    });
  }

  // Investment check
  if (income > 0 && investments / income < 0.1) {
    recommendations.push({
      type: 'suggestion',
      icon: '📈',
      title: 'Boost Your Investments',
      message: 'Financial experts recommend investing at least 10% of income. Consider setting up a SIP.'
    });
  }

  // Subscription check
  const subSpend = byCategory['cat_subscriptions'] || 0;
  if (subSpend > 0 && income > 0 && subSpend / income > 0.05) {
    recommendations.push({
      type: 'warning',
      icon: '📺',
      title: 'High Subscription Spend',
      message: `Subscriptions account for ${Math.round(subSpend / income * 100)}% of income. Review and cancel unused services.`
    });
  }

  // Food check
  const foodSpend = byCategory['cat_food'] || 0;
  if (foodSpend > 0 && income > 0 && foodSpend / income > 0.15) {
    recommendations.push({
      type: 'suggestion',
      icon: '🍔',
      title: 'Food Spending Alert',
      message: `Food expenses are ${Math.round(foodSpend / income * 100)}% of your income. Consider cooking at home more often.`
    });
  }

  // Great health score
  if (healthScore >= 75) {
    recommendations.push({
      type: 'success',
      icon: '🎉',
      title: 'Excellent Financial Health!',
      message: 'You\'re on track. Keep maintaining your savings and investment habits.'
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      type: 'info',
      icon: '💡',
      title: 'Looking Good',
      message: 'Your finances look balanced. Keep tracking to get more insights.'
    });
  }

  return recommendations;
}

/**
 * Predict next month's spending based on last 3 months.
 */
export function predictNextMonthSpending(transactions) {
  const now = new Date();
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);

  const recent = transactions.filter(t => {
    if (t.type !== 'expense') return false;
    return new Date(t.date) >= threeMonthsAgo;
  });

  if (recent.length === 0) return { predicted: 0, confidence: 'low' };

  // Group by month
  const byMonth = {};
  recent.forEach(t => {
    const key = `${new Date(t.date).getFullYear()}-${new Date(t.date).getMonth()}`;
    byMonth[key] = (byMonth[key] || 0) + t.amount;
  });

  const months = Object.values(byMonth);
  if (months.length === 0) return { predicted: 0, confidence: 'low' };

  const avg = months.reduce((a, b) => a + b, 0) / months.length;
  const confidence = months.length >= 3 ? 'high' : months.length >= 2 ? 'medium' : 'low';

  return { predicted: Math.round(avg), confidence };
}

/**
 * Detect recurring / subscription transactions.
 */
export function detectRecurring(transactions) {
  const descCount = {};
  transactions.forEach(t => {
    if (!t.description) return;
    const key = t.description.toLowerCase().trim();
    descCount[key] = (descCount[key] || 0) + 1;
  });

  return Object.entries(descCount)
    .filter(([, count]) => count >= 2)
    .map(([desc, count]) => ({ description: desc, occurrences: count }));
}

/**
 * Spending split: expense vs savings vs investment.
 */
export function getSpendingSplit(transactions) {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const investments = transactions.filter(t => t.categoryId === 'cat_investment').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions
    .filter(t => t.type === 'expense' && t.categoryId !== 'cat_investment')
    .reduce((s, t) => s + t.amount, 0);
  const savings = Math.max(0, income - expenses - investments);
  const total = expenses + investments + savings || 1;

  return {
    expenses: Math.round((expenses / total) * 100),
    investments: Math.round((investments / total) * 100),
    savings: Math.round((savings / total) * 100)
  };
}
