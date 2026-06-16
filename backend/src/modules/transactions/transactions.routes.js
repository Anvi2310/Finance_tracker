import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';
import { categorize } from '../../services/categorizer.js';

const router = express.Router();

// GET /api/transactions
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const { type, categoryId, accountId, startDate, endDate, search, sortBy = 'date', sortOrder = 'desc', limit = 50, offset = 0 } = req.query;
    let txns = db.data.transactions.filter(t => t.userId === req.user.id);

    if (type) txns = txns.filter(t => t.type === type);
    if (categoryId) txns = txns.filter(t => t.categoryId === categoryId);
    if (accountId) txns = txns.filter(t => t.accountId === accountId);
    if (startDate) txns = txns.filter(t => new Date(t.date) >= new Date(startDate));
    if (endDate) txns = txns.filter(t => new Date(t.date) <= new Date(endDate));
    
    // Search in description and notes
    if (search) {
      const searchLow = search.toLowerCase();
      txns = txns.filter(t => 
        t.description.toLowerCase().includes(searchLow) || 
        t.notes.toLowerCase().includes(searchLow)
      );
    }

    // Sort
    txns.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case 'amount':
          aVal = a.amount;
          bVal = b.amount;
          break;
        case 'description':
          aVal = a.description.toLowerCase();
          bVal = b.description.toLowerCase();
          break;
        case 'category':
          aVal = a.categoryId;
          bVal = b.categoryId;
          break;
        case 'date':
        default:
          aVal = new Date(a.date);
          bVal = new Date(b.date);
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = txns.length;
    const paginated = txns.slice(Number(offset), Number(offset) + Number(limit));

    res.json({ transactions: paginated, total, limit: Number(limit), offset: Number(offset) });
  } catch (err) { next(err); }
});

// POST /api/transactions
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { description, amount, type, categoryId, date, notes, tags, accountId } = req.body;
    if (!description || !amount || !type)
      return res.status(400).json({ error: 'description, amount and type are required.' });
    if (!['income', 'expense'].includes(type))
      return res.status(400).json({ error: 'type must be income or expense.' });
    if (isNaN(amount) || Number(amount) <= 0)
      return res.status(400).json({ error: 'amount must be a positive number.' });

    await db.read();

    // Auto-categorize if no category provided
    const resolvedCategory = categoryId || categorize(description, req.user.id);

    const txn = {
      id: uuidv4(),
      userId: req.user.id,
      description: description.trim(),
      amount: Number(amount),
      type,
      categoryId: resolvedCategory,
      accountId: accountId || null,
      date: date || new Date().toISOString(),
      notes: notes || '',
      tags: tags || [],
      autoCategorized: !categoryId,
      createdAt: new Date().toISOString()
    };

    db.data.transactions.push(txn);
    await db.write();
    res.status(201).json(txn);
  } catch (err) { next(err); }
});

// PUT /api/transactions/:id
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const txn = db.data.transactions.find(t => t.id === req.params.id && t.userId === req.user.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found.' });

    const { description, amount, type, categoryId, date, notes, tags } = req.body;
    
    // Validate category change
    if (categoryId) {
      const category = db.data.categories.find(c => c.id === categoryId);
      if (!category) return res.status(404).json({ error: 'Category not found.' });
      
      // Check if user can use this category
      if (!category.isSystem && category.userId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to use this category.' });
      }
      
      txn.categoryId = categoryId;
      txn.autoCategorized = false;
    }
    
    if (description) txn.description = description.trim();
    if (amount !== undefined && amount > 0) txn.amount = Number(amount);
    if (type && ['income', 'expense'].includes(type)) txn.type = type;
    if (date) txn.date = date;
    if (notes !== undefined) txn.notes = notes;
    if (tags) txn.tags = tags;
    txn.updatedAt = new Date().toISOString();

    await db.write();
    res.json(txn);
  } catch (err) { next(err); }
});

// DELETE /api/transactions/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.transactions.findIndex(t => t.id === req.params.id && t.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Transaction not found.' });
    db.data.transactions.splice(idx, 1);
    await db.write();
    res.json({ message: 'Transaction deleted.' });
  } catch (err) { next(err); }
});

// GET /api/transactions/summary
router.get('/summary', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const { month, year } = req.query;
    let txns = db.data.transactions.filter(t => t.userId === req.user.id);

    if (month && year) {
      txns = txns.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() + 1 === Number(month) && d.getFullYear() === Number(year);
      });
    }

    const income = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    const byCategory = {};
    const categoryDetails = {};
    
    txns.forEach(t => {
      if (t.type === 'expense') {
        byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + t.amount;
        
        // Build category details with count and amount
        if (!categoryDetails[t.categoryId]) {
          const cat = db.data.categories.find(c => c.id === t.categoryId);
          categoryDetails[t.categoryId] = {
            category: cat,
            count: 0,
            amount: 0
          };
        }
        categoryDetails[t.categoryId].count++;
        categoryDetails[t.categoryId].amount += t.amount;
      }
    });

    res.json({ 
      income, 
      expenses, 
      balance: income - expenses, 
      byCategory,
      categoryDetails: Object.values(categoryDetails).sort((a, b) => b.amount - a.amount)
    });
  } catch (err) { next(err); }
});

// GET /api/transactions/by-category/:categoryId
// Get all transactions for a specific category with statistics
router.get('/by-category/:categoryId', authenticate, async (req, res, next) => {
  try {
    await db.read();
    
    const category = db.data.categories.find(c => c.id === req.params.categoryId);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    
    if (!category.isSystem && category.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to access this category.' });
    }
    
    const txns = db.data.transactions.filter(t => 
      t.categoryId === req.params.categoryId && 
      t.userId === req.user.id
    );
    
    const stats = {
      totalCount: txns.length,
      totalAmount: txns.reduce((s, t) => s + t.amount, 0),
      expenseCount: txns.filter(t => t.type === 'expense').length,
      expenseAmount: txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      incomeCount: txns.filter(t => t.type === 'income').length,
      incomeAmount: txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      averageAmount: txns.length > 0 ? txns.reduce((s, t) => s + t.amount, 0) / txns.length : 0
    };
    
    res.json({ category, transactions: txns, stats });
  } catch (err) { next(err); }
});

// POST /api/transactions/recategorize
router.post('/recategorize', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const userTxns = db.data.transactions.filter(t => t.userId === req.user.id && t.autoCategorized);
    let updated = 0;
    userTxns.forEach(t => {
      const newCat = categorize(t.description, req.user.id);
      if (newCat !== t.categoryId) { t.categoryId = newCat; updated++; }
    });
    await db.write();
    res.json({ message: `Re-categorized ${updated} transactions.`, updated });
  } catch (err) { next(err); }
});

// POST /api/transactions/bulk-reassign
// Reassign multiple transactions to a new category
router.post('/bulk-reassign', authenticate, async (req, res, next) => {
  try {
    const { transactionIds, newCategoryId } = req.body;
    
    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return res.status(400).json({ error: 'transactionIds array is required.' });
    }
    if (!newCategoryId) {
      return res.status(400).json({ error: 'newCategoryId is required.' });
    }

    await db.read();
    
    // Validate the target category exists
    const targetCategory = db.data.categories.find(c => c.id === newCategoryId);
    if (!targetCategory) {
      return res.status(404).json({ error: 'Target category not found.' });
    }
    
    // Check authorization
    if (!targetCategory.isSystem && targetCategory.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to use this category.' });
    }
    
    // Reassign transactions
    let updated = 0;
    transactionIds.forEach(txnId => {
      const txn = db.data.transactions.find(t => t.id === txnId && t.userId === req.user.id);
      if (txn) {
        txn.categoryId = newCategoryId;
        txn.autoCategorized = false;
        txn.updatedAt = new Date().toISOString();
        updated++;
      }
    });
    
    await db.write();
    res.json({ 
      message: `Re-assigned ${updated} transactions to ${targetCategory.name}.`,
      updated 
    });
  } catch (err) { next(err); }
});

export default router;
