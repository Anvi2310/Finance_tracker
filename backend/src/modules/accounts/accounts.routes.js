import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// GET /api/accounts - Get all accounts for user
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const accounts = db.data.accounts.filter(a => a.userId === req.user.id);
    res.json(accounts);
  } catch (err) { next(err); }
});

// GET /api/accounts/:id - Get single account
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const account = db.data.accounts.find(a => a.id === req.params.id && a.userId === req.user.id);
    if (!account) return res.status(404).json({ error: 'Account not found.' });
    res.json(account);
  } catch (err) { next(err); }
});

// POST /api/accounts - Create new account
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, type, icon, color, currency } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'name and type are required.' });
    if (!['savings', 'checking', 'investment', 'credit', 'loan', 'other'].includes(type))
      return res.status(400).json({ error: 'Invalid account type.' });

    await db.read();
    
    const account = {
      id: uuidv4(),
      userId: req.user.id,
      name: name.trim(),
      type,
      icon: icon || '🏦',
      color: color || '#3B82F6',
      balance: 0,
      currency: currency || req.user.currency || 'INR',
      createdAt: new Date().toISOString()
    };

    db.data.accounts.push(account);
    await db.write();
    res.status(201).json(account);
  } catch (err) { next(err); }
});

// PUT /api/accounts/:id - Update account
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const account = db.data.accounts.find(a => a.id === req.params.id && a.userId === req.user.id);
    if (!account) return res.status(404).json({ error: 'Account not found.' });

    const { name, type, icon, color, balance } = req.body;
    if (name) account.name = name.trim();
    if (type) account.type = type;
    if (icon) account.icon = icon;
    if (color) account.color = color;
    if (balance !== undefined) account.balance = Number(balance);
    account.updatedAt = new Date().toISOString();

    await db.write();
    res.json(account);
  } catch (err) { next(err); }
});

// DELETE /api/accounts/:id - Delete account
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    
    // Check if account has transactions
    const txns = db.data.transactions.filter(t => t.accountId === req.params.id && t.userId === req.user.id);
    if (txns.length > 0) {
      return res.status(400).json({ error: 'Cannot delete account with transactions. Please reassign or delete transactions first.' });
    }

    const idx = db.data.accounts.findIndex(a => a.id === req.params.id && a.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Account not found.' });

    db.data.accounts.splice(idx, 1);
    await db.write();
    res.json({ message: 'Account deleted.' });
  } catch (err) { next(err); }
});

// GET /api/accounts/:id/balance - Get account balance
router.get('/:id/balance', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const account = db.data.accounts.find(a => a.id === req.params.id && a.userId === req.user.id);
    if (!account) return res.status(404).json({ error: 'Account not found.' });

    const txns = db.data.transactions.filter(t => t.accountId === req.params.id && t.userId === req.user.id);
    let balance = 0;

    // For now, return stored balance. In real app, calculate from transactions
    balance = account.balance;

    res.json({ accountId: req.params.id, balance, transactionCount: txns.length });
  } catch (err) { next(err); }
});

export default router;
