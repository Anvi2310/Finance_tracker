/**
 * Builds a factual snapshot of ONE user's finances from the database.
 * This is the "personal" half of the retrieval: the LLM sees only this user's numbers.
 */
import { calculateHealthScore, getScoreLabel } from '../healthScore.js';

const inr = n => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;

function monthTotals(txns, year, month) {
  const inMonth = txns.filter(t => {
    const d = new Date(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  const income = inMonth.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = inMonth.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { inMonth, income, expenses };
}

export function buildUserContext(data, userId, now = new Date()) {
  const txns = data.transactions.filter(t => t.userId === userId);
  const catName = id => data.categories.find(c => c.id === id)?.name || id || 'Uncategorised';

  if (!txns.length) {
    return { text: 'The user has not recorded any transactions yet.', facts: {} };
  }

  const { score, breakdown } = calculateHealthScore(txns);
  const { label } = getScoreLabel(score);
  // Use the most recent month that has transactions (demo data may be older than today).
  const latest = new Date(Math.max(...txns.map(t => new Date(t.date).getTime())));
  const ref = latest < new Date(now.getFullYear(), now.getMonth(), 1) ? latest : now;
  const cur = monthTotals(txns, ref.getFullYear(), ref.getMonth());
  const prevDate = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
  const prev = monthTotals(txns, prevDate.getFullYear(), prevDate.getMonth());

  // Top expense categories this month (fall back to last month if this month is empty)
  const basis = cur.expenses > 0 ? cur : prev;
  const byCat = {};
  basis.inMonth.filter(t => t.type === 'expense').forEach(t => {
    byCat[t.categoryId] = (byCat[t.categoryId] || 0) + t.amount;
  });
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, amt]) => `${catName(id)} ${inr(amt)}`);

  const now0 = ref.getMonth(), y0 = ref.getFullYear();
  const budgets = (data.budgetGoals || []).filter(g => g.userId === userId).map(g => {
    const spent = txns.filter(t => t.type === 'expense' && t.categoryId === g.categoryId &&
      new Date(t.date).getMonth() === now0 && new Date(t.date).getFullYear() === y0)
      .reduce((s, t) => s + t.amount, 0);
    return `${catName(g.categoryId)}: spent ${inr(spent)} of ${inr(g.amount)} (${Math.round((spent / g.amount) * 100)}%)`;
  });

  const savings = (data.savingsGoals || []).filter(g => g.userId === userId)
    .map(g => `${g.name}: ${inr(g.currentAmount)} of ${inr(g.targetAmount)}${g.targetDate ? ` by ${String(g.targetDate).slice(0, 10)}` : ""}`);

  const recurring = (data.recurringTransactions || []).filter(r => r.userId === userId && r.type === 'expense');
  const monthlyRecurring = recurring.filter(r => r.frequency === 'monthly').reduce((s, r) => s + r.amount, 0);

  const holdings = (data.portfolioHoldings || []).filter(h => h.userId === userId);
  const portfolioCost = holdings.reduce((s, h) => s + h.avgPrice * h.quantity, 0);
  const balances = (data.accounts || []).filter(a => a.userId === userId).reduce((s, a) => s + (a.balance || 0), 0);

  const monthName = d => d.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const rate = m => (m.income > 0 ? `${Math.round(((m.income - m.expenses) / m.income) * 100)}%` : 'n/a');

  const isCurrentMonth = ref.getFullYear() === now.getFullYear() && ref.getMonth() === now.getMonth();
  const staleNote = isCurrentMonth ? null :
    `DATA NOTE: There are no transactions recorded for ${monthName(now)}. The most recent data is from ${monthName(ref)}. When the user asks about "this month", say this first, then give the ${monthName(ref)} figures and label them clearly with that month.`;

  const lines = [
    staleNote,
    `Financial health score: ${score}/100 (${label}); savings ${breakdown.savings}/40, spending control ${breakdown.spending}/30, investment ${breakdown.investment}/30.`,
    `${monthName(ref)}${ref === now ? ' so far' : ''}: income ${inr(cur.income)}, expenses ${inr(cur.expenses)}, savings rate ${rate(cur)}.`,
    `${monthName(prevDate)}: income ${inr(prev.income)}, expenses ${inr(prev.expenses)}, savings rate ${rate(prev)}.`,
    topCats.length ? `Top spending categories (${monthName(basis === cur ? ref : prevDate)}): ${topCats.join(', ')}.` : null,
    budgets.length ? `Category budgets (${monthName(ref)}): ${budgets.join('; ')}.` : 'No category budgets set.',
    savings.length ? `Savings goals: ${savings.join('; ')}.` : 'No savings goals set.',
    recurring.length ? `Recurring expenses: ${recurring.length} items, about ${inr(monthlyRecurring)} per month for monthly ones (${recurring.map(r => r.description).join(', ')}).` : null,
    `Total account balances: ${inr(balances)}. Portfolio at cost: ${inr(portfolioCost)} across ${holdings.length} holdings.`
  ].filter(Boolean);

  return { text: lines.join('\n'), facts: { score, label, current: cur, previous: prev, topCats } };
}
