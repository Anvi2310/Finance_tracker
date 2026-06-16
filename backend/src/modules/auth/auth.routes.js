import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

function getLoginAttempts(email) {
  return db.data.loginAttempts.find(a => a.email === email) || null;
}
function recordFailedAttempt(email) {
  const existing = db.data.loginAttempts.find(a => a.email === email);
  if (existing) { existing.count += 1; existing.lastAttempt = Date.now(); }
  else { db.data.loginAttempts.push({ email, count: 1, lastAttempt: Date.now() }); }
}
function clearAttempts(email) {
  db.data.loginAttempts = db.data.loginAttempts.filter(a => a.email !== email);
}

function recordLoginHistory(userId, email, success, ip) {
  if (!db.data.loginHistory) db.data.loginHistory = [];
  db.data.loginHistory.push({
    id: uuidv4(),
    userId,
    email,
    success,
    ip: ip || 'unknown',
    timestamp: new Date().toISOString()
  });
  // Keep max 1000 entries
  if (db.data.loginHistory.length > 1000) {
    db.data.loginHistory = db.data.loginHistory.slice(-1000);
  }
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: 'Name, email and password are required.' });

    await db.read();
    const exists = db.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) return res.status(409).json({ error: 'User with this email already exists.' });

    const hashed = await bcrypt.hash(password, 12);
    const user = {
      id: uuidv4(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashed,
      avatar: null,
      currency: 'INR',
      isActive: true,
      isAdmin: false,
      createdAt: new Date().toISOString()
    };

    db.data.users.push(user);
    await db.write();

    const token = jwt.sign({ id: user.id, email: user.email, isAdmin: false }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

    const { password: _, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required.' });

    await db.read();
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';

    // Check lockout
    const attempts = getLoginAttempts(email);
    if (attempts && attempts.count >= MAX_ATTEMPTS) {
      const elapsed = Date.now() - attempts.lastAttempt;
      if (elapsed < LOCKOUT_MS) {
        const remaining = Math.ceil((LOCKOUT_MS - elapsed) / 60000);
        return res.status(429).json({ error: `Too many failed attempts. Try again in ${remaining} minute(s).` });
      } else {
        clearAttempts(email);
      }
    }

    const user = db.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      recordFailedAttempt(email);
      recordLoginHistory(null, email, false, ip);
      await db.write();
      return res.status(404).json({ error: 'User not found. Please register first.' });
    }

    // Check if account is active
    if (user.isActive === false) {
      recordLoginHistory(user.id, email, false, ip);
      await db.write();
      return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      recordFailedAttempt(email);
      recordLoginHistory(user.id, email, false, ip);
      await db.write();
      const att = getLoginAttempts(email);
      const remAttempts = MAX_ATTEMPTS - (att?.count || 0);
      return res.status(401).json({ error: `Invalid password. ${remAttempts} attempt(s) remaining.` });
    }

    clearAttempts(email);
    recordLoginHistory(user.id, email, true, ip);
    await db.write();

    const token = jwt.sign(
      { id: user.id, email: user.email, isAdmin: user.isAdmin || false },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) { next(err); }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const user = db.data.users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) { next(err); }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, currency, avatar } = req.body;
    await db.read();
    const user = db.data.users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (name) user.name = name.trim();
    if (currency) user.currency = currency;
    if (avatar !== undefined) user.avatar = avatar;
    await db.write();
    const { password: _, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) { next(err); }
});

export default router;
