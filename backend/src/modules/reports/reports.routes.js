import express from 'express';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const userId = req.user.id;
    let { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      // Default to current month if dates are not provided
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      endDate = new Date().toISOString();
    }

    const start = new Date(startDate).getTime();
    const end = new Date(endDate).setHours(23, 59, 59, 999);

    const userTransactions = db.data.transactions.filter(t => t.userId === userId);
    
    // Filter by Date
    const filteredTxns = userTransactions.filter(t => {
      const tTime = new Date(t.date).getTime();
      return tTime >= start && tTime <= end;
    });

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryBreakdown = {};

    filteredTxns.forEach(t => {
      if (t.type === 'income') {
        totalIncome += t.amount;
      } else if (t.type === 'expense') {
        totalExpense += t.amount;
        if (!categoryBreakdown[t.categoryId]) {
          categoryBreakdown[t.categoryId] = 0;
        }
        categoryBreakdown[t.categoryId] += t.amount;
      }
    });

    // Resolve Category Names
    const categoriesList = db.data.categories;
    const breakdownArray = Object.keys(categoryBreakdown).map(catId => {
      const cat = categoriesList.find(c => c.id === catId);
      return {
        id: catId,
        name: cat ? cat.name : 'Unknown',
        amount: categoryBreakdown[catId]
      };
    }).sort((a, b) => b.amount - a.amount);

    return res.json({
      startDate,
      endDate,
      totalIncome,
      totalExpense,
      netSavings: totalIncome - totalExpense,
      categoryBreakdown: breakdownArray,
      transactionsCount: filteredTxns.length
    });

  } catch (err) {
    next(err);
  }
});

export default router;
