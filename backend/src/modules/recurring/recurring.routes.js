import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// Helper function to get next due date
function getNextDueDate(lastDate, frequency) {
  const date = new Date(lastDate);
  switch (frequency) {
    case 'daily':
      date.setDate(date.getDate() + 1);
      break;
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'biweekly':
      date.setDate(date.getDate() + 14);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
    default:
      date.setMonth(date.getMonth() + 1);
  }
  return date.toISOString();
}

// GET /api/recurring - Get all recurring transactions
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const recurring = db.data.recurringTransactions.filter(r => r.userId === req.user.id);
    res.json(recurring);
  } catch (err) { next(err); }
});

// GET /api/recurring/:id - Get single recurring transaction
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const recurring = db.data.recurringTransactions.find(r => r.id === req.params.id && r.userId === req.user.id);
    if (!recurring) return res.status(404).json({ error: 'Recurring transaction not found.' });
    res.json(recurring);
  } catch (err) { next(err); }
});

// POST /api/recurring - Create recurring transaction
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { description, amount, type, categoryId, frequency, startDate, endDate, accountId } = req.body;
    if (!description || !amount || !type || !frequency)
      return res.status(400).json({ error: 'description, amount, type, and frequency are required.' });
    if (!['income', 'expense'].includes(type))
      return res.status(400).json({ error: 'type must be income or expense.' });
    if (!['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'yearly'].includes(frequency))
      return res.status(400).json({ error: 'Invalid frequency.' });

    await db.read();

    const start = startDate || new Date().toISOString();
    const nextDue = getNextDueDate(start, frequency);

    const recurring = {
      id: uuidv4(),
      userId: req.user.id,
      description: description.trim(),
      amount: Number(amount),
      type,
      categoryId: categoryId || 'cat_other',
      frequency,
      startDate: start,
      endDate: endDate || null,
      nextDueDate: nextDue,
      accountId: accountId || null,
      active: true,
      createdAt: new Date().toISOString()
    };

    db.data.recurringTransactions.push(recurring);
    await db.write();
    res.status(201).json(recurring);
  } catch (err) { next(err); }
});

// PUT /api/recurring/:id - Update recurring transaction
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const recurring = db.data.recurringTransactions.find(r => r.id === req.params.id && r.userId === req.user.id);
    if (!recurring) return res.status(404).json({ error: 'Recurring transaction not found.' });

    const { description, amount, type, categoryId, frequency, endDate, accountId, active, nextDueDate } = req.body;
    if (description) recurring.description = description.trim();
    if (amount) recurring.amount = Number(amount);
    if (type) recurring.type = type;
    if (categoryId) recurring.categoryId = categoryId;
    if (frequency) recurring.frequency = frequency;
    if (endDate !== undefined) recurring.endDate = endDate;
    if (accountId !== undefined) recurring.accountId = accountId;
    if (active !== undefined) recurring.active = active;
    if (nextDueDate) recurring.nextDueDate = nextDueDate;
    recurring.updatedAt = new Date().toISOString();

    await db.write();
    res.json(recurring);
  } catch (err) { next(err); }
});

// DELETE /api/recurring/:id - Delete recurring transaction
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.recurringTransactions.findIndex(r => r.id === req.params.id && r.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Recurring transaction not found.' });

    db.data.recurringTransactions.splice(idx, 1);
    await db.write();
    res.json({ message: 'Recurring transaction deleted.' });
  } catch (err) { next(err); }
});

// POST /api/recurring/:id/trigger - Manually trigger a recurring transaction
router.post('/:id/trigger', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const recurring = db.data.recurringTransactions.find(r => r.id === req.params.id && r.userId === req.user.id);
    if (!recurring) return res.status(404).json({ error: 'Recurring transaction not found.' });
    if (!recurring.active) return res.status(400).json({ error: 'Recurring transaction is not active.' });

    // Create actual transaction from recurring template
    const txn = {
      id: uuidv4(),
      userId: req.user.id,
      description: recurring.description,
      amount: recurring.amount,
      type: recurring.type,
      categoryId: recurring.categoryId,
      accountId: recurring.accountId,
      date: new Date().toISOString(),
      notes: `Auto-generated from recurring: ${recurring.description}`,
      tags: ['recurring'],
      autoCategorized: false,
      createdAt: new Date().toISOString()
    };

    db.data.transactions.push(txn);

    // Update nextDueDate
    recurring.nextDueDate = getNextDueDate(recurring.nextDueDate, recurring.frequency);

    await db.write();
    res.status(201).json({ message: 'Recurring transaction triggered.', transaction: txn });
  } catch (err) { next(err); }
});

// POST /api/recurring/process - Process all due recurring transactions (admin/system endpoint)
router.post('/process/all', async (req, res, next) => {
  try {
    await db.read();
    const now = new Date();
    const processed = [];

    db.data.recurringTransactions.filter(r => r.active && (!r.endDate || new Date(r.endDate) > now)).forEach(recurring => {
      const nextDue = new Date(recurring.nextDueDate);
      if (nextDue <= now) {
        const txn = {
          id: uuidv4(),
          userId: recurring.userId,
          description: recurring.description,
          amount: recurring.amount,
          type: recurring.type,
          categoryId: recurring.categoryId,
          accountId: recurring.accountId,
          date: new Date().toISOString(),
          notes: `Auto-generated from recurring: ${recurring.description}`,
          tags: ['recurring'],
          autoCategorized: false,
          createdAt: new Date().toISOString()
        };

        db.data.transactions.push(txn);
        recurring.nextDueDate = getNextDueDate(recurring.nextDueDate, recurring.frequency);
        processed.push(txn);
      }
    });

    await db.write();
    res.json({ message: `${processed.length} recurring transactions processed.`, processed });
  } catch (err) { next(err); }
});

export default router;
