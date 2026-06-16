import express from 'express';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';
import { calculateHealthScore, getScoreLabel } from '../../services/healthScore.js';
import {
  generateRecommendations,
  predictNextMonthSpending,
  detectRecurring,
  getSpendingSplit
} from '../../services/insights.js';

const router = express.Router();

// GET /api/insights — full insights payload
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const txns = db.data.transactions.filter(t => t.userId === req.user.id);
    const { score, breakdown, stats } = calculateHealthScore(txns);
    const label = getScoreLabel(score);
    const recommendations = generateRecommendations(txns, score);
    const prediction = predictNextMonthSpending(txns);
    const recurring = detectRecurring(txns);
    const split = getSpendingSplit(txns);

    // Monthly trend (last 6 months)
    const trend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const month = d.getMonth();
      const year = d.getFullYear();
      const monthTxns = txns.filter(t => {
        const td = new Date(t.date);
        return td.getMonth() === month && td.getFullYear() === year;
      });
      const income = monthTxns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expenses = monthTxns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      trend.push({
        month: d.toLocaleString('default', { month: 'short' }),
        year,
        income,
        expenses,
        savings: income - expenses
      });
    }

    res.json({
      healthScore: { score, breakdown, stats, ...label },
      recommendations,
      prediction,
      recurring,
      split,
      trend
    });
  } catch (err) { next(err); }
});

// GET /api/insights/networth
router.get('/networth', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const txns = db.data.transactions.filter(t => t.userId === req.user.id);
    const income = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const cashBalance = income - expenses;

    const holdings = db.data.portfolioHoldings.filter(h => h.userId === req.user.id);
    const portfolioValue = holdings.reduce((s, h) => s + h.avgPrice * h.quantity, 0);
    const netWorth = cashBalance + portfolioValue;

    res.json({ cashBalance, portfolioValue, netWorth });
  } catch (err) { next(err); }
});

export default router;
