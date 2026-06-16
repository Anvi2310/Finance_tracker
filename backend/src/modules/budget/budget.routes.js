import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// ─── BUDGET GOALS ────────────────────────────────────────────────────────────

// GET /api/budget/goals
router.get('/goals', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const goals = db.data.budgetGoals.filter(g => g.userId === req.user.id);
    // Enrich with current spend
    const now = new Date();
    const enriched = goals.map(goal => {
      const spent = db.data.transactions
        .filter(t =>
          t.userId === req.user.id &&
          t.type === 'expense' &&
          t.categoryId === goal.categoryId &&
          new Date(t.date).getMonth() === now.getMonth() &&
          new Date(t.date).getFullYear() === now.getFullYear()
        )
        .reduce((s, t) => s + t.amount, 0);
      return { ...goal, spent, remaining: Math.max(0, goal.amount - spent), pct: Math.min(100, Math.round((spent / goal.amount) * 100)) };
    });
    res.json(enriched);
  } catch (err) { next(err); }
});

// POST /api/budget/goals
router.post('/goals', authenticate, async (req, res, next) => {
  try {
    const { categoryId, amount, period = 'monthly' } = req.body;
    if (!categoryId || !amount)
      return res.status(400).json({ error: 'categoryId and amount are required.' });

    await db.read();
    // One budget per category
    const existing = db.data.budgetGoals.find(g => g.userId === req.user.id && g.categoryId === categoryId);
    if (existing) {
      existing.amount = Number(amount);
      existing.period = period;
      await db.write();
      return res.json(existing);
    }

    const goal = { id: uuidv4(), userId: req.user.id, categoryId, amount: Number(amount), period, createdAt: new Date().toISOString() };
    db.data.budgetGoals.push(goal);
    await db.write();
    res.status(201).json(goal);
  } catch (err) { next(err); }
});

// DELETE /api/budget/goals/:id
router.delete('/goals/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.budgetGoals.findIndex(g => g.id === req.params.id && g.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Goal not found.' });
    db.data.budgetGoals.splice(idx, 1);
    await db.write();
    res.json({ message: 'Goal deleted.' });
  } catch (err) { next(err); }
});

// ─── SAVINGS GOALS ───────────────────────────────────────────────────────────

// GET /api/budget/savings
router.get('/savings', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const goals = db.data.savingsGoals.filter(g => g.userId === req.user.id);
    res.json(goals);
  } catch (err) { next(err); }
});

// POST /api/budget/savings
router.post('/savings', authenticate, async (req, res, next) => {
  try {
    const { name, targetAmount, targetDate, currentAmount = 0 } = req.body;
    if (!name || !targetAmount)
      return res.status(400).json({ error: 'name and targetAmount are required.' });

    await db.read();
    const goal = {
      id: uuidv4(),
      userId: req.user.id,
      name: name.trim(),
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount),
      targetDate: targetDate || null,
      createdAt: new Date().toISOString()
    };
    db.data.savingsGoals.push(goal);
    await db.write();
    res.status(201).json(goal);
  } catch (err) { next(err); }
});

// PUT /api/budget/savings/:id
router.put('/savings/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const goal = db.data.savingsGoals.find(g => g.id === req.params.id && g.userId === req.user.id);
    if (!goal) return res.status(404).json({ error: 'Savings goal not found.' });
    const { name, targetAmount, targetDate, currentAmount } = req.body;
    if (name) goal.name = name.trim();
    if (targetAmount) goal.targetAmount = Number(targetAmount);
    if (targetDate !== undefined) goal.targetDate = targetDate;
    if (currentAmount !== undefined) goal.currentAmount = Number(currentAmount);
    await db.write();
    res.json(goal);
  } catch (err) { next(err); }
});

// DELETE /api/budget/savings/:id
router.delete('/savings/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.savingsGoals.findIndex(g => g.id === req.params.id && g.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Goal not found.' });
    db.data.savingsGoals.splice(idx, 1);
    await db.write();
    res.json({ message: 'Goal deleted.' });
  } catch (err) { next(err); }
});

export default router;
