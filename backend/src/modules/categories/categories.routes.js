import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// Validation helpers
const isValidColor = (color) => /^#[0-9A-F]{6}$/i.test(color);
const isValidIcon = (icon) => icon && icon.length > 0 && icon.length <= 2;

// GET /api/categories — all global categories
router.get('/', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const systemCategories = db.data.categories.filter(c => c.isSystem);
    const userCategories = db.data.categories.filter(c => !c.isSystem && c.userId === req.user.id);
    
    // Enrich with transaction counts
    const enriched = (cats) => cats.map(c => {
      const count = db.data.transactions.filter(t => t.categoryId === c.id && t.userId === req.user.id).length;
      return { ...c, transactionCount: count };
    });
    
    res.json({
      system: enriched(systemCategories),
      custom: enriched(userCategories)
    });
  } catch (err) { next(err); }
});

// GET /api/categories/:id — get specific category with stats
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const category = db.data.categories.find(c => c.id === req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    
    // Check if user can access (system or own custom)
    if (category.isSystem === false && category.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to access this category.' });
    }
    
    // Calculate stats
    const txns = db.data.transactions.filter(t => t.categoryId === c.id && t.userId === req.user.id);
    const stats = {
      totalTransactions: txns.length,
      totalAmount: txns.reduce((sum, t) => sum + (t.type === 'expense' ? t.amount : -t.amount), 0),
      expenseCount: txns.filter(t => t.type === 'expense').length,
      incomeCount: txns.filter(t => t.type === 'income').length,
      averageAmount: txns.length > 0 ? txns.reduce((sum, t) => sum + t.amount, 0) / txns.length : 0
    };
    
    res.json({ ...category, stats });
  } catch (err) { next(err); }
});

// GET /api/categories/rules — all rules (global + user's)
router.get('/rules', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const rules = db.data.categoryRules.filter(r => r.userId === null || r.userId === req.user.id);
    res.json(rules.sort((a, b) => (b.priority || 0) - (a.priority || 0)));
  } catch (err) { next(err); }
});

// GET /api/categories/:id/rules — get rules for a specific category
router.get('/:id/rules', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const category = db.data.categories.find(c => c.id === req.params.id);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    
    if (!category.isSystem && category.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to access this category.' });
    }
    
    const rules = db.data.categoryRules.filter(r => 
      r.categoryId === req.params.id && 
      (r.userId === null || r.userId === req.user.id)
    );
    res.json(rules.sort((a, b) => (b.priority || 0) - (a.priority || 0)));
  } catch (err) { next(err); }
});

// POST /api/categories — create custom category
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, icon, color, type } = req.body;
    
    // Validation
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'name is required and must not be empty.' });
    }
    if (!['income', 'expense', 'both'].includes(type)) {
      return res.status(400).json({ error: 'type must be income, expense, or both.' });
    }
    if (color && !isValidColor(color)) {
      return res.status(400).json({ error: 'color must be a valid hex color (e.g., #FFFFFF).' });
    }
    if (icon && !isValidIcon(icon)) {
      return res.status(400).json({ error: 'icon must be a valid emoji or short string.' });
    }

    await db.read();
    
    // Check for duplicate custom category name
    const duplicate = db.data.categories.find(c => 
      !c.isSystem && 
      c.userId === req.user.id && 
      c.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (duplicate) {
      return res.status(400).json({ error: 'A custom category with this name already exists.' });
    }

    const category = {
      id: `cat_${uuidv4()}`,
      userId: req.user.id,
      name: name.trim(),
      icon: icon || '📦',
      color: color || '#9CA3AF',
      type: type || 'expense',
      isSystem: false,
      createdAt: new Date().toISOString()
    };

    db.data.categories.push(category);
    await db.write();
    res.status(201).json(category);
  } catch (err) { next(err); }
});

// PUT /api/categories/:id — update custom category
router.put('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const category = db.data.categories.find(c => c.id === req.params.id && !c.isSystem && c.userId === req.user.id);
    if (!category) return res.status(404).json({ error: 'Category not found or is a system category.' });

    const { name, icon, color, type } = req.body;
    
    // Validation
    if (name !== undefined && name.trim().length === 0) {
      return res.status(400).json({ error: 'name must not be empty.' });
    }
    if (type && !['income', 'expense', 'both'].includes(type)) {
      return res.status(400).json({ error: 'type must be income, expense, or both.' });
    }
    if (color && !isValidColor(color)) {
      return res.status(400).json({ error: 'color must be a valid hex color (e.g., #FFFFFF).' });
    }
    if (icon && !isValidIcon(icon)) {
      return res.status(400).json({ error: 'icon must be a valid emoji or short string.' });
    }
    
    // Check for duplicate name (excluding current category)
    if (name) {
      const duplicate = db.data.categories.find(c => 
        c.id !== req.params.id &&
        !c.isSystem && 
        c.userId === req.user.id && 
        c.name.toLowerCase() === name.trim().toLowerCase()
      );
      if (duplicate) {
        return res.status(400).json({ error: 'A custom category with this name already exists.' });
      }
      category.name = name.trim();
    }
    
    if (icon) category.icon = icon;
    if (color) category.color = color;
    if (type) category.type = type;
    category.updatedAt = new Date().toISOString();

    await db.write();
    res.json(category);
  } catch (err) { next(err); }
});

// DELETE /api/categories/:id — delete custom category
// Optionally reassign transactions via query param ?reassignTo=categoryId
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const category = db.data.categories.find(c => c.id === req.params.id && !c.isSystem && c.userId === req.user.id);
    if (!category) return res.status(404).json({ error: 'Category not found or is a system category.' });

    // Check if category has transactions
    const txns = db.data.transactions.filter(t => t.categoryId === req.params.id && t.userId === req.user.id);
    
    if (txns.length > 0 && !req.query.reassignTo) {
      return res.status(400).json({ 
        error: 'Cannot delete category with transactions. Please use ?reassignTo=categoryId to reassign them first.',
        transactionCount: txns.length
      });
    }
    
    // If reassigning, validate the target category exists
    if (req.query.reassignTo) {
      const targetCategory = db.data.categories.find(c => c.id === req.query.reassignTo);
      if (!targetCategory) {
        return res.status(400).json({ error: 'Target category for reassignment not found.' });
      }
      if (!targetCategory.isSystem && targetCategory.userId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to reassign to this category.' });
      }
      
      // Reassign all transactions
      txns.forEach(t => {
        t.categoryId = req.query.reassignTo;
        t.updatedAt = new Date().toISOString();
      });
    }

    // Delete the category
    const idx = db.data.categories.findIndex(c => c.id === req.params.id);
    db.data.categories.splice(idx, 1);

    // Also delete related rules
    db.data.categoryRules = db.data.categoryRules.filter(r => r.categoryId !== req.params.id);

    await db.write();
    res.json({ 
      message: 'Category deleted successfully.',
      transactionsReassigned: txns.length
    });
  } catch (err) { next(err); }
});

// POST /api/categories/rules — add a custom rule
router.post('/rules', authenticate, async (req, res, next) => {
  try {
    const { keyword, categoryId, priority } = req.body;
    
    // Validation
    if (!keyword || keyword.trim().length === 0) {
      return res.status(400).json({ error: 'keyword is required and must not be empty.' });
    }
    if (!categoryId) {
      return res.status(400).json({ error: 'categoryId is required.' });
    }

    await db.read();
    
    const cat = db.data.categories.find(c => c.id === categoryId);
    if (!cat) return res.status(404).json({ error: 'Category not found.' });
    
    // Check authorization for custom categories
    if (!cat.isSystem && cat.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to create rules for this category.' });
    }
    
    // Check for duplicate keyword for this category
    const duplicate = db.data.categoryRules.find(r =>
      r.categoryId === categoryId &&
      (r.userId === null || r.userId === req.user.id) &&
      r.keyword.toLowerCase() === keyword.trim().toLowerCase()
    );
    if (duplicate) {
      return res.status(400).json({ error: 'A rule with this keyword already exists for this category.' });
    }

    const rule = {
      id: uuidv4(),
      keyword: keyword.toLowerCase().trim(),
      categoryId,
      priority: priority || 1,
      userId: req.user.id,
      createdAt: new Date().toISOString()
    };
    db.data.categoryRules.push(rule);
    await db.write();
    res.status(201).json(rule);
  } catch (err) { next(err); }
});

// PUT /api/categories/rules/:id — update a rule
router.put('/rules/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const rule = db.data.categoryRules.find(r => r.id === req.params.id && r.userId === req.user.id);
    if (!rule) return res.status(404).json({ error: 'Rule not found.' });

    const { keyword, priority } = req.body;
    
    if (keyword !== undefined) {
      if (keyword.trim().length === 0) {
        return res.status(400).json({ error: 'keyword must not be empty.' });
      }
      rule.keyword = keyword.toLowerCase().trim();
    }
    
    if (priority !== undefined) {
      rule.priority = priority;
    }
    
    rule.updatedAt = new Date().toISOString();
    await db.write();
    res.json(rule);
  } catch (err) { next(err); }
});

// DELETE /api/categories/rules/:id
router.delete('/rules/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.categoryRules.findIndex(r => r.id === req.params.id && r.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Rule not found or is a system rule.' });
    db.data.categoryRules.splice(idx, 1);
    await db.write();
    res.json({ message: 'Rule deleted.' });
  } catch (err) { next(err); }
});

export default router;
