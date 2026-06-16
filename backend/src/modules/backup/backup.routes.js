import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// POST /api/backup - Create backup of user data
router.post('/', authenticate, async (req, res, next) => {
  try {
    await db.read();

    // Collect all user data
    const userData = {
      id: uuidv4(),
      userId: req.user.id,
      backupDate: new Date().toISOString(),
      data: {
        user: db.data.users.find(u => u.id === req.user.id),
        transactions: db.data.transactions.filter(t => t.userId === req.user.id),
        categories: db.data.categories,
        categoryRules: db.data.categoryRules.filter(r => !r.userId || r.userId === req.user.id),
        budgetGoals: db.data.budgetGoals.filter(b => b.userId === req.user.id),
        savingsGoals: db.data.savingsGoals.filter(s => s.userId === req.user.id),
        accounts: db.data.accounts.filter(a => a.userId === req.user.id),
        recurringTransactions: db.data.recurringTransactions.filter(r => r.userId === req.user.id),
        portfolioHoldings: db.data.portfolioHoldings.filter(p => p.userId === req.user.id),
        portfolioTransactions: db.data.portfolioTransactions.filter(p => p.userId === req.user.id),
      }
    };

    // Store backup
    if (!db.data.backups) db.data.backups = [];
    db.data.backups.push(userData);

    // Keep only last 10 backups per user
    const userBackups = db.data.backups.filter(b => b.userId === req.user.id);
    if (userBackups.length > 10) {
      const toKeep = userBackups.slice(-10).map(b => b.id);
      db.data.backups = db.data.backups.filter(b => b.userId !== req.user.id || toKeep.includes(b.id));
    }

    await db.write();

    res.status(201).json({
      message: 'Backup created successfully.',
      backup: {
        id: userData.id,
        backupDate: userData.backupDate,
        size: JSON.stringify(userData).length,
        itemCount: Object.values(userData.data).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
      }
    });
  } catch (err) { next(err); }
});

// GET /api/backup - Get list of backups
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const backups = (db.data.backups || [])
      .filter(b => b.userId === req.user.id)
      .map(b => ({
        id: b.id,
        backupDate: b.backupDate,
        size: JSON.stringify(b.data).length,
        itemCount: Object.values(b.data).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
      }))
      .sort((a, b) => new Date(b.backupDate) - new Date(a.backupDate));

    res.json(backups);
  } catch (err) { next(err); }
});

// GET /api/backup/:id - Download/View single backup
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const backup = (db.data.backups || []).find(b => b.id === req.params.id && b.userId === req.user.id);
    if (!backup) return res.status(404).json({ error: 'Backup not found.' });

    res.json(backup);
  } catch (err) { next(err); }
});

// POST /api/backup/:id/restore - Restore from backup
router.post('/:id/restore', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const backup = (db.data.backups || []).find(b => b.id === req.params.id && b.userId === req.user.id);
    if (!backup) return res.status(404).json({ error: 'Backup not found.' });

    // Restore user data
    const backupData = backup.data;

    // Restore transactions
    db.data.transactions = db.data.transactions.filter(t => t.userId !== req.user.id);
    if (backupData.transactions) db.data.transactions.push(...backupData.transactions);

    // Restore budget goals
    db.data.budgetGoals = db.data.budgetGoals.filter(b => b.userId !== req.user.id);
    if (backupData.budgetGoals) db.data.budgetGoals.push(...backupData.budgetGoals);

    // Restore savings goals
    db.data.savingsGoals = db.data.savingsGoals.filter(s => s.userId !== req.user.id);
    if (backupData.savingsGoals) db.data.savingsGoals.push(...backupData.savingsGoals);

    // Restore accounts
    db.data.accounts = db.data.accounts.filter(a => a.userId !== req.user.id);
    if (backupData.accounts) db.data.accounts.push(...backupData.accounts);

    // Restore recurring transactions
    db.data.recurringTransactions = db.data.recurringTransactions.filter(r => r.userId !== req.user.id);
    if (backupData.recurringTransactions) db.data.recurringTransactions.push(...backupData.recurringTransactions);

    // Restore portfolio data
    db.data.portfolioHoldings = db.data.portfolioHoldings.filter(p => p.userId !== req.user.id);
    if (backupData.portfolioHoldings) db.data.portfolioHoldings.push(...backupData.portfolioHoldings);

    db.data.portfolioTransactions = db.data.portfolioTransactions.filter(p => p.userId !== req.user.id);
    if (backupData.portfolioTransactions) db.data.portfolioTransactions.push(...backupData.portfolioTransactions);

    await db.write();

    res.json({
      message: 'Restore completed successfully.',
      details: {
        transactionsRestored: backupData.transactions?.length || 0,
        accountsRestored: backupData.accounts?.length || 0,
        budgetGoalsRestored: backupData.budgetGoals?.length || 0,
        savingsGoalsRestored: backupData.savingsGoals?.length || 0,
        recurringTransactionsRestored: backupData.recurringTransactions?.length || 0,
      }
    });
  } catch (err) { next(err); }
});

// DELETE /api/backup/:id - Delete backup
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = (db.data.backups || []).findIndex(b => b.id === req.params.id && b.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Backup not found.' });

    db.data.backups.splice(idx, 1);
    await db.write();
    res.json({ message: 'Backup deleted.' });
  } catch (err) { next(err); }
});

export default router;
