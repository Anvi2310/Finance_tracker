import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { initDb, db } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes           from './modules/auth/auth.routes.js';
import transactionRoutes    from './modules/transactions/transactions.routes.js';
import categoryRoutes       from './modules/categories/categories.routes.js';
import budgetRoutes         from './modules/budget/budget.routes.js';
import portfolioRoutes      from './modules/portfolio/portfolio.routes.js';
import insightsRoutes       from './modules/insights/insights.routes.js';
import notificationsRoutes  from './modules/notifications/notifications.routes.js';
import reportsRoutes        from './modules/reports/reports.routes.js';
import adminRoutes          from './modules/admin/admin.routes.js';
import accountsRoutes       from './modules/accounts/accounts.routes.js';
import recurringRoutes      from './modules/recurring/recurring.routes.js';
import backupRoutes         from './modules/backup/backup.routes.js';
import assistantRoutes      from './modules/assistant/assistant.routes.js';
import { buildKnowledgeBase } from './services/rag/knowledgeBase.js';

const app = express();
app.set('trust proxy', 1); // behind Render's proxy: use the real client IP for rate limiting
const PORT = process.env.PORT || 4000;

// ─── Security ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));

// ─── Rate limiting ───────────────────────────────────────────────────────────
const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false });
const authLimiter   = rateLimit({ windowMs: 15 * 60 * 1000, max: 30,  standardHeaders: true, legacyHeaders: false });
app.use(globalLimiter);

// ─── Parsers ─────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',          authLimiter, authRoutes);
app.use('/api/transactions',  transactionRoutes);
app.use('/api/categories',    categoryRoutes);
app.use('/api/accounts',      accountsRoutes);
app.use('/api/recurring',     recurringRoutes);
app.use('/api/backup',        backupRoutes);
app.use('/api/budget',        budgetRoutes);
app.use('/api/portfolio',     portfolioRoutes);
app.use('/api/insights',      insightsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reports',       reportsRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/assistant',     assistantRoutes);

app.get('/api/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ─── Static serving (production) ─────────────────────────────────────────────
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicPath = path.join(__dirname, '../public');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(publicPath));
  app.get('*', (req, res) => res.sendFile(path.join(publicPath, 'index.html')));
}

// ─── Error Handler ───────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Seed admin user ─────────────────────────────────────────────────────────
async function seedAdmin() {
  const adminEmail    = process.env.ADMIN_EMAIL    || 'admin@fintrack.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminName     = process.env.ADMIN_NAME     || 'Super Admin';

  const existing = db.data.users.find(u => u.email.toLowerCase() === adminEmail.toLowerCase());
  if (!existing) {
    const hashed = await bcrypt.hash(adminPassword, 12);
    db.data.users.push({
      id: uuidv4(),
      name: adminName,
      email: adminEmail.toLowerCase(),
      password: hashed,
      avatar: null,
      currency: 'INR',
      isActive: true,
      isAdmin: true,
      createdAt: new Date().toISOString()
    });
    await db.write();
    console.log(`   Admin seeded → ${adminEmail}`);
  } else if (!existing.isAdmin) {
    // Upgrade existing account to admin if needed
    existing.isAdmin = true;
    if (!existing.isActive) existing.isActive = true;
    await db.write();
    console.log(`   Existing user promoted to admin → ${adminEmail}`);
  }
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────
async function bootstrap() {
  await initDb();
  await seedAdmin();
  await buildKnowledgeBase();
  app.listen(PORT, () => {
    console.log(`\n🚀 FinTrack API running at http://localhost:${PORT}`);
    console.log(`   Broker Mode:    ${process.env.BROKER_MODE || 'mock'}`);
    console.log(`   Frontend:       ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
    console.log(`   Admin Panel:    http://localhost:5173/admin/login`);
    console.log(`   Admin Email:    ${process.env.ADMIN_EMAIL || 'admin@fintrack.com'}`);
    console.log(`   Admin Password: ${process.env.ADMIN_PASSWORD || 'Admin@1234'}\n`);
  });
}

bootstrap().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
