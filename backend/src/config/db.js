import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../data/db.json');

const adapter = new JSONFile(dbPath);
export const db = new Low(adapter, {
  users: [],
  transactions: [],
  categories: [],
  categoryRules: [],
  budgetGoals: [],
  savingsGoals: [],
  portfolioHoldings: [],
  portfolioTransactions: [],
  brokerConnections: [],
  loginAttempts: [],
  loginHistory: [],
  accounts: [],
  recurringTransactions: [],
  generatedRecurringTxns: [],
  backups: []
});

export async function initDb() {
  await db.read();
}
