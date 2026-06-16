import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// GET /api/notifications
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const userId = req.user.id;
    const notifications = [];
    const now = new Date();

    // 1. Budget Alerts
    const budgetGoals = db.data.budgetGoals.filter(g => g.userId === userId);
    for (const goal of budgetGoals) {
      const category = db.data.categories.find(c => c.id === goal.categoryId);
      const categoryName = category ? category.name : 'Unknown';

      const spent = db.data.transactions
        .filter(t =>
          t.userId === userId &&
          t.type === 'expense' &&
          t.categoryId === goal.categoryId &&
          new Date(t.date).getMonth() === now.getMonth() &&
          new Date(t.date).getFullYear() === now.getFullYear()
        )
        .reduce((s, t) => s + t.amount, 0);

      const ratio = spent / goal.amount;
      
      if (ratio >= 1.0) {
        notifications.push({
          id: uuidv4(),
          type: 'danger',
          title: 'Budget Exceeded',
          message: `You have exceeded your ${categoryName} budget by ₹${(spent - goal.amount).toLocaleString('en-IN')}.`,
          timestamp: new Date().toISOString()
        });
      } else if (ratio >= 0.85) {
        notifications.push({
          id: uuidv4(),
          type: 'warning',
          title: 'High Budget Usage',
          message: `You have used ${(ratio * 100).toFixed(0)}% of your ${categoryName} budget.`,
          timestamp: new Date().toISOString()
        });
      }
    }

    // 2. Savings Alerts
    const savingsGoals = db.data.savingsGoals.filter(g => g.userId === userId);
    for (const goal of savingsGoals) {
      const ratio = goal.currentAmount / goal.targetAmount;
      if (ratio < 0.20) {
        notifications.push({
          id: uuidv4(),
          type: 'info',
          title: 'Savings Goal Behind',
          message: `Your savings goal "${goal.name}" is currently under 20% funded (₹${goal.currentAmount.toLocaleString('en-IN')}). Try to add some funds!`,
          timestamp: new Date().toISOString()
        });
      }
    }

    // 3. General Notifications
    if (notifications.length === 0) {
      notifications.push({
        id: uuidv4(),
        type: 'success',
        title: 'All Good!',
        message: 'Your finances are looking healthy. Keep it up!',
        timestamp: new Date().toISOString()
      });
    }

    // Sort by type (danger > warning > info > success)
    const typeWeights = { danger: 3, warning: 2, info: 1, success: 0 };
    notifications.sort((a, b) => typeWeights[b.type] - typeWeights[a.type]);

    res.json(notifications);
  } catch (err) {
    next(err);
  }
});

export default router;
