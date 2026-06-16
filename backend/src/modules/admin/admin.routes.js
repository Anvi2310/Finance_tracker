import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticateAdmin } from '../../middleware/adminAuth.js';

const router = express.Router();

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/admin/login
// ──────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required.' });

    await db.read();
    const user = db.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user || !user.isAdmin)
      return res.status(403).json({ error: 'Invalid admin credentials.' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(401).json({ error: 'Invalid admin credentials.' });

    const token = jwt.sign(
      { id: user.id, email: user.email, isAdmin: true },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/admin/stats  — Platform-wide overview
// ──────────────────────────────────────────────────────────────────────────────
router.get('/stats', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const users = db.data.users.filter(u => !u.isAdmin);
    const txns  = db.data.transactions || [];
    const history = db.data.loginHistory || [];

    const totalIncome  = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    // Active today (logged in within last 24h)
    const oneDayAgo = Date.now() - 86400000;
    const activeToday = new Set(
      history.filter(h => h.success && new Date(h.timestamp).getTime() > oneDayAgo).map(h => h.userId)
    ).size;

    // Logins per day (last 7 days)
    const loginsPerDay = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const dayStr = day.toISOString().substring(0, 10);
      loginsPerDay.push({
        date: dayStr,
        count: history.filter(h => h.success && h.timestamp.startsWith(dayStr)).length
      });
    }

    res.json({
      totalUsers:    users.length,
      activeUsers:   users.filter(u => u.isActive !== false).length,
      inactiveUsers: users.filter(u => u.isActive === false).length,
      activeToday,
      totalTransactions: txns.length,
      totalIncome,
      totalExpense,
      netFlow: totalIncome - totalExpense,
      loginsPerDay,
      recentLogins: history.slice(-10).reverse()
    });
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/admin/users  — All users with login history summary
// ──────────────────────────────────────────────────────────────────────────────
router.get('/users', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const history = db.data.loginHistory || [];
    const txns    = db.data.transactions || [];

    const users = db.data.users
      .filter(u => !u.isAdmin)
      .map(u => {
        const { password: _, ...safe } = u;
        const userHistory = history.filter(h => h.userId === u.id);
        const lastLogin   = userHistory.filter(h => h.success).slice(-1)[0] || null;
        const failedLogins = userHistory.filter(h => !h.success).length;
        const txnCount    = txns.filter(t => t.userId === u.id).length;
        return {
          ...safe,
          lastLogin:    lastLogin?.timestamp || null,
          lastLoginIp:  lastLogin?.ip || null,
          totalLogins:  userHistory.filter(h => h.success).length,
          failedLogins,
          txnCount,
          loginHistory: userHistory.slice(-20).reverse()
        };
      });

    res.json(users);
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/admin/users/:id  — Single user detail
// ──────────────────────────────────────────────────────────────────────────────
router.get('/users/:id', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const user = db.data.users.find(u => u.id === req.params.id);
    if (!user || user.isAdmin) return res.status(404).json({ error: 'User not found.' });

    const { password: _, ...safe } = user;
    const history = (db.data.loginHistory || []).filter(h => h.userId === user.id);
    const txns    = (db.data.transactions || []).filter(t => t.userId === user.id);

    const totalIncome  = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    res.json({
      ...safe,
      loginHistory: history.slice(-50).reverse(),
      totalLogins:  history.filter(h => h.success).length,
      failedLogins: history.filter(h => !h.success).length,
      lastLogin:    history.filter(h => h.success).slice(-1)[0]?.timestamp || null,
      transactions: txns.slice(-20).reverse(),
      stats: { totalIncome, totalExpense, netSavings: totalIncome - totalExpense, txnCount: txns.length }
    });
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// PUT /api/admin/users/:id/toggle  — Activate / Deactivate
// ──────────────────────────────────────────────────────────────────────────────
router.put('/users/:id/toggle', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const user = db.data.users.find(u => u.id === req.params.id);
    if (!user || user.isAdmin) return res.status(404).json({ error: 'User not found.' });

    user.isActive = !(user.isActive !== false);
    await db.write();

    const { password: _, ...safe } = user;
    res.json({ message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully.`, user: safe });
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// DELETE /api/admin/users/:id  — Remove user and all their data
// ──────────────────────────────────────────────────────────────────────────────
router.delete('/users/:id', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.users.findIndex(u => u.id === req.params.id && !u.isAdmin);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });

    const userId = req.params.id;
    db.data.users.splice(idx, 1);
    db.data.transactions      = (db.data.transactions      || []).filter(t => t.userId !== userId);
    db.data.budgetGoals       = (db.data.budgetGoals       || []).filter(t => t.userId !== userId);
    db.data.savingsGoals      = (db.data.savingsGoals      || []).filter(t => t.userId !== userId);
    db.data.portfolioHoldings = (db.data.portfolioHoldings || []).filter(t => t.userId !== userId);
    db.data.loginHistory      = (db.data.loginHistory      || []).filter(t => t.userId !== userId);
    await db.write();

    res.json({ message: 'User and all associated data deleted successfully.' });
  } catch (err) { next(err); }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/admin/login-history  — All recent login events
// ──────────────────────────────────────────────────────────────────────────────
router.get('/login-history', authenticateAdmin, async (req, res, next) => {
  try {
    await db.read();
    const history = (db.data.loginHistory || []).slice(-200).reverse();
    res.json(history);
  } catch (err) { next(err); }
});

export default router;
