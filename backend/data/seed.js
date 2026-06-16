import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { fileURLToPath } from 'url';
import path from 'path';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'db.json');

const adapter = new JSONFile(dbPath);
const db = new Low(adapter, {
  users: [], transactions: [], categories: [], categoryRules: [],
  budgetGoals: [], savingsGoals: [], portfolioHoldings: [],
  portfolioTransactions: [], brokerConnections: [], loginAttempts: [],
  accounts: [], recurringTransactions: [], generatedRecurringTxns: [], backups: []
});

async function seed() {
  await db.read();

  console.log('🌱 Seeding FinTrack database...\n');

  // ─── Demo User ──────────────────────────────────────────────
  const password = await bcrypt.hash('demo123', 12);
  const userId = uuidv4();
  const user = {
    id: userId,
    name: 'Anvith Chakilam',
    email: 'demo@fintrack.app',
    password,
    avatar: null,
    currency: 'INR',
    createdAt: new Date().toISOString()
  };

  db.data.users = [user];
  console.log('✓ Demo user created: demo@fintrack.app / demo123');

  const now = new Date();

  // ─── Categories (keep existing) ────────────────────────────
  // Categories and rules are already in db.json, keep them
  if (!db.data.categories || db.data.categories.length === 0) {
    db.data.categories = [
      { id: 'cat_food', name: 'Food & Dining', icon: '🍔', color: '#F59E0B', isSystem: true },
      { id: 'cat_travel', name: 'Travel', icon: '🚕', color: '#8B5CF6', isSystem: true },
      { id: 'cat_shopping', name: 'Shopping', icon: '🛍️', color: '#EC4899', isSystem: true },
      { id: 'cat_investment', name: 'Investment', icon: '📈', color: '#10B981', isSystem: true },
      { id: 'cat_subscriptions', name: 'Subscriptions', icon: '🎬', color: '#3B82F6', isSystem: true },
      { id: 'cat_utilities', name: 'Utilities', icon: '🏠', color: '#6B7280', isSystem: true },
      { id: 'cat_income', name: 'Income', icon: '💰', color: '#10B981', isSystem: true },
      { id: 'cat_health', name: 'Health', icon: '🏥', color: '#EF4444', isSystem: true },
      { id: 'cat_education', name: 'Education', icon: '📚', color: '#F97316', isSystem: true },
      { id: 'cat_other', name: 'Other', icon: '📦', color: '#9CA3AF', isSystem: true }
    ];
  }

  // ─── Financial Accounts ─────────────────────────────────────
  const accountIds = {};
  if (!db.data.accounts || db.data.accounts.length === 0) {
    const accounts = [
      { id: uuidv4(), userId, name: 'Salary Account', icon: '🏦', color: '#3B82F6', type: 'savings', balance: 185000, currency: 'INR', createdAt: new Date(now.getTime() - 120*86400000).toISOString() },
      { id: uuidv4(), userId, name: 'Personal Wallet', icon: '💳', color: '#10B981', type: 'checking', balance: 25000, currency: 'INR', createdAt: new Date(now.getTime() - 90*86400000).toISOString() },
      { id: uuidv4(), userId, name: 'Investment Account', icon: '📈', color: '#F59E0B', type: 'investment', balance: 450000, currency: 'INR', createdAt: new Date(now.getTime() - 60*86400000).toISOString() },
    ];
    db.data.accounts = accounts;
    accountIds.salary = accounts[0].id;
    accountIds.wallet = accounts[1].id;
    accountIds.invest = accounts[2].id;
  } else {
    accountIds.salary = db.data.accounts[0]?.id;
    accountIds.wallet = db.data.accounts[1]?.id;
    accountIds.invest = db.data.accounts[2]?.id;
  }
  console.log('✓ 3 financial accounts seeded');

  // ─── Transactions (3 months of realistic data) ─────────────
  const txns = [];

  function addTxn(description, amount, type, categoryId, daysAgo, notes = '', accountId = accountIds.wallet) {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    txns.push({
      id: uuidv4(),
      userId,
      description,
      amount,
      type,
      categoryId,
      accountId,
      date: date.toISOString(),
      notes,
      tags: [],
      autoCategorized: true,
      createdAt: date.toISOString()
    });
  }

  // Income (monthly salaries)
  addTxn('Salary - April 2026', 85000, 'income', 'cat_income', 5, 'Monthly salary credit', accountIds.salary);
  addTxn('Salary - March 2026', 85000, 'income', 'cat_income', 35, 'Monthly salary credit', accountIds.salary);
  addTxn('Salary - February 2026', 85000, 'income', 'cat_income', 63, 'Monthly salary credit', accountIds.salary);
  addTxn('Freelance payment - Web project', 15000, 'income', 'cat_income', 20, 'Client project delivery', accountIds.salary);
  addTxn('Freelance - UI design', 8000, 'income', 'cat_income', 50, 'Logo design project', accountIds.salary);

  // Food & Dining
  addTxn('Swiggy - Biryani House', 450, 'expense', 'cat_food', 1);
  addTxn('Zomato - Pizza delivery', 599, 'expense', 'cat_food', 3);
  addTxn('Swiggy - South Indian', 320, 'expense', 'cat_food', 6);
  addTxn('KFC - Bucket meal', 799, 'expense', 'cat_food', 10);
  addTxn('Dominos - Medium pizza', 549, 'expense', 'cat_food', 14);
  addTxn('Zomato - Chinese food', 680, 'expense', 'cat_food', 18);
  addTxn('Swiggy - Healthy bowl', 390, 'expense', 'cat_food', 22);
  addTxn('McDonalds - Combo meal', 299, 'expense', 'cat_food', 28);
  addTxn('Swiggy - Late night snack', 250, 'expense', 'cat_food', 35);
  addTxn('Zomato - Restaurant order', 1200, 'expense', 'cat_food', 42);
  addTxn('Swiggy - North Indian thali', 380, 'expense', 'cat_food', 55);
  addTxn('KFC - Zinger box', 499, 'expense', 'cat_food', 60);

  // Travel
  addTxn('Uber - Office commute', 180, 'expense', 'cat_travel', 2);
  addTxn('Ola - Airport pickup', 850, 'expense', 'cat_travel', 8);
  addTxn('Rapido - Bike ride', 75, 'expense', 'cat_travel', 12);
  addTxn('Uber - Evening ride', 220, 'expense', 'cat_travel', 16);
  addTxn('Metro recharge', 500, 'expense', 'cat_travel', 25);
  addTxn('Ola - Weekend trip', 450, 'expense', 'cat_travel', 38);
  addTxn('Uber - Daily commute', 150, 'expense', 'cat_travel', 48);

  // Shopping
  addTxn('Amazon - Wireless earbuds', 2499, 'expense', 'cat_shopping', 4);
  addTxn('Flipkart - Phone case', 399, 'expense', 'cat_shopping', 15);
  addTxn('Myntra - T-shirts pack', 1299, 'expense', 'cat_shopping', 30);
  addTxn('Amazon - Laptop stand', 1899, 'expense', 'cat_shopping', 45);
  addTxn('Flipkart - Books order', 650, 'expense', 'cat_shopping', 55);

  // Subscriptions
  addTxn('Netflix - Monthly', 649, 'expense', 'cat_subscriptions', 5);
  addTxn('Spotify - Premium', 119, 'expense', 'cat_subscriptions', 5);
  addTxn('Hotstar - Annual (pro-rata)', 250, 'expense', 'cat_subscriptions', 5);
  addTxn('Netflix - Monthly', 649, 'expense', 'cat_subscriptions', 35);
  addTxn('Spotify - Premium', 119, 'expense', 'cat_subscriptions', 35);
  addTxn('Netflix - Monthly', 649, 'expense', 'cat_subscriptions', 65);
  addTxn('Spotify - Premium', 119, 'expense', 'cat_subscriptions', 65);

  // Utilities
  addTxn('Electricity bill - April', 1800, 'expense', 'cat_utilities', 7);
  addTxn('Broadband - Airtel', 999, 'expense', 'cat_utilities', 7);
  addTxn('Water bill', 350, 'expense', 'cat_utilities', 7);
  addTxn('Electricity bill - March', 2100, 'expense', 'cat_utilities', 37);
  addTxn('Broadband - Airtel', 999, 'expense', 'cat_utilities', 37);

  // Investments
  addTxn('Zerodha - SIP NIFTY50', 5000, 'expense', 'cat_investment', 3);
  addTxn('Groww - Mutual Fund SIP', 3000, 'expense', 'cat_investment', 3);
  addTxn('Zerodha - Stock purchase', 8000, 'expense', 'cat_investment', 20);
  addTxn('Zerodha - SIP NIFTY50', 5000, 'expense', 'cat_investment', 33);
  addTxn('Groww - Mutual Fund SIP', 3000, 'expense', 'cat_investment', 33);
  addTxn('Zerodha - SIP NIFTY50', 5000, 'expense', 'cat_investment', 63);

  // Health
  addTxn('Pharmacy - Medicines', 450, 'expense', 'cat_health', 9);
  addTxn('Hospital - Health checkup', 2500, 'expense', 'cat_health', 40);

  // Education
  addTxn('Udemy - React course', 499, 'expense', 'cat_education', 11);
  addTxn('Coursera - ML specialization', 3200, 'expense', 'cat_education', 50);

  db.data.transactions = txns;
  console.log(`✓ ${txns.length} transactions seeded (3 months of data)`);

  // ─── Portfolio Holdings ─────────────────────────────────────
  db.data.portfolioHoldings = [
    { id: uuidv4(), userId, symbol: 'RELIANCE', quantity: 10, avgPrice: 2650.00, type: 'stock', createdAt: new Date(now.getTime() - 60*86400000).toISOString() },
    { id: uuidv4(), userId, symbol: 'TCS', quantity: 5, avgPrice: 3750.00, type: 'stock', createdAt: new Date(now.getTime() - 45*86400000).toISOString() },
    { id: uuidv4(), userId, symbol: 'INFY', quantity: 15, avgPrice: 1380.00, type: 'stock', createdAt: new Date(now.getTime() - 30*86400000).toISOString() },
    { id: uuidv4(), userId, symbol: 'HDFCBANK', quantity: 8, avgPrice: 1580.00, type: 'stock', createdAt: new Date(now.getTime() - 50*86400000).toISOString() },
    { id: uuidv4(), userId, symbol: 'NIFTY50', quantity: 20, avgPrice: 21500.00, type: 'etf', createdAt: new Date(now.getTime() - 70*86400000).toISOString() },
    { id: uuidv4(), userId, symbol: 'GOLDBEES', quantity: 100, avgPrice: 55.50, type: 'etf', createdAt: new Date(now.getTime() - 80*86400000).toISOString() },
  ];
  console.log('✓ 6 portfolio holdings seeded');

  // ─── Portfolio Transactions ─────────────────────────────────
  db.data.portfolioTransactions = [
    { id: uuidv4(), userId, symbol: 'RELIANCE', type: 'buy', quantity: 10, price: 2650.00, total: 26500, date: new Date(now.getTime() - 60*86400000).toISOString(), createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, symbol: 'TCS', type: 'buy', quantity: 5, price: 3750.00, total: 18750, date: new Date(now.getTime() - 45*86400000).toISOString(), createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, symbol: 'INFY', type: 'buy', quantity: 15, price: 1380.00, total: 20700, date: new Date(now.getTime() - 30*86400000).toISOString(), createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, symbol: 'HDFCBANK', type: 'buy', quantity: 8, price: 1580.00, total: 12640, date: new Date(now.getTime() - 50*86400000).toISOString(), createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, symbol: 'NIFTY50', type: 'buy', quantity: 20, price: 21500.00, total: 430000, date: new Date(now.getTime() - 70*86400000).toISOString(), createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, symbol: 'GOLDBEES', type: 'buy', quantity: 100, price: 55.50, total: 5550, date: new Date(now.getTime() - 80*86400000).toISOString(), createdAt: new Date().toISOString() },
  ];
  console.log('✓ 6 portfolio transactions seeded');

  // ─── Budget Goals ───────────────────────────────────────────
  db.data.budgetGoals = [
    { id: uuidv4(), userId, categoryId: 'cat_food', amount: 5000, period: 'monthly', createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, categoryId: 'cat_shopping', amount: 3000, period: 'monthly', createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, categoryId: 'cat_subscriptions', amount: 1500, period: 'monthly', createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, categoryId: 'cat_travel', amount: 2000, period: 'monthly', createdAt: new Date().toISOString() },
  ];
  console.log('✓ 4 budget goals seeded');

  // ─── Savings Goals ──────────────────────────────────────────
  const sixMonthsLater = new Date(now);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);
  const oneYearLater = new Date(now);
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

  db.data.savingsGoals = [
    { id: uuidv4(), userId, name: 'Emergency Fund', targetAmount: 200000, currentAmount: 85000, targetDate: oneYearLater.toISOString().split('T')[0], createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, name: 'Goa Trip', targetAmount: 30000, currentAmount: 12000, targetDate: sixMonthsLater.toISOString().split('T')[0], createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, name: 'New Laptop', targetAmount: 80000, currentAmount: 45000, targetDate: null, createdAt: new Date().toISOString() },
  ];
  console.log('✓ 3 savings goals seeded');

  // ─── Clear login attempts ──────────────────────────────────
  db.data.loginAttempts = [];
  db.data.brokerConnections = [];

  // ─── Financial Accounts ─────────────────────────────────────
  db.data.accounts = [
    { id: uuidv4(), userId, name: 'Salary Account', icon: '🏦', color: '#3B82F6', type: 'savings', balance: 185000, currency: 'INR', createdAt: new Date(now.getTime() - 120*86400000).toISOString() },
    { id: uuidv4(), userId, name: 'Personal Wallet', icon: '💳', color: '#10B981', type: 'checking', balance: 25000, currency: 'INR', createdAt: new Date(now.getTime() - 90*86400000).toISOString() },
    { id: uuidv4(), userId, name: 'Investment Account', icon: '📈', color: '#F59E0B', type: 'investment', balance: 450000, currency: 'INR', createdAt: new Date(now.getTime() - 60*86400000).toISOString() },
  ];
  console.log('✓ 3 financial accounts seeded');

  // ─── Recurring Transactions ─────────────────────────────────
  db.data.recurringTransactions = [
    { id: uuidv4(), userId, description: 'Monthly Netflix', amount: 649, type: 'expense', categoryId: 'cat_subscriptions', frequency: 'monthly', startDate: new Date(now.getTime() - 120*86400000).toISOString(), nextDueDate: new Date(now.getTime() + 5*86400000).toISOString(), active: true, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, description: 'Monthly Spotify', amount: 119, type: 'expense', categoryId: 'cat_subscriptions', frequency: 'monthly', startDate: new Date(now.getTime() - 120*86400000).toISOString(), nextDueDate: new Date(now.getTime() + 5*86400000).toISOString(), active: true, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, description: 'Monthly Salary', amount: 85000, type: 'income', categoryId: 'cat_income', frequency: 'monthly', startDate: new Date(now.getTime() - 120*86400000).toISOString(), nextDueDate: new Date(now.getTime() + 5*86400000).toISOString(), active: true, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, description: 'Biweekly Gym', amount: 500, type: 'expense', categoryId: 'cat_health', frequency: 'weekly', startDate: new Date(now.getTime() - 80*86400000).toISOString(), nextDueDate: new Date(now.getTime() + 3*86400000).toISOString(), active: true, createdAt: new Date().toISOString() },
    { id: uuidv4(), userId, description: 'Monthly SIP - Mutual Fund', amount: 5000, type: 'expense', categoryId: 'cat_investment', frequency: 'monthly', startDate: new Date(now.getTime() - 120*86400000).toISOString(), nextDueDate: new Date(now.getTime() + 5*86400000).toISOString(), active: true, createdAt: new Date().toISOString() },
  ];
  console.log('✓ 5 recurring transactions seeded');

  // ─── Initialize backup and restore arrays ───────────────────
  db.data.backups = [];
  console.log('✓ Backup/Restore system initialized');

  await db.write();
  console.log('\n🎉 Seed complete! Start the app and login with:');
  console.log('   Email:    demo@fintrack.app');
  console.log('   Password: demo123\n');
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
