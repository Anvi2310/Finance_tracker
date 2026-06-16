const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// Read current db.json
const db = JSON.parse(fs.readFileSync('./db.json', 'utf8'));

// Demo transaction data
const demoTransactions = [
  // John Smith - 12 transactions
  { userId: 'user-001-john-smith', description: 'Office Supplies', amount: 2500, type: 'expense', category: 'cat_shopping', date: '2026-04-20' },
  { userId: 'user-001-john-smith', description: 'Salary', amount: 75000, type: 'income', category: 'cat_income', date: '2026-04-15' },
  { userId: 'user-001-john-smith', description: 'Coffee Shop', amount: 350, type: 'expense', category: 'cat_food', date: '2026-04-19' },
  { userId: 'user-001-john-smith', description: 'Uber Ride', amount: 450, type: 'expense', category: 'cat_travel', date: '2026-04-18' },
  { userId: 'user-001-john-smith', description: 'Netflix Subscription', amount: 199, type: 'expense', category: 'cat_subscriptions', date: '2026-04-17' },
  { userId: 'user-001-john-smith', description: 'Gym Membership', amount: 1200, type: 'expense', category: 'cat_health', date: '2026-04-10' },
  { userId: 'user-001-john-smith', description: 'Freelance Project', amount: 15000, type: 'income', category: 'cat_income', date: '2026-04-05' },
  { userId: 'user-001-john-smith', description: 'Dinner', amount: 1850, type: 'expense', category: 'cat_food', date: '2026-04-14' },

  // Sarah Johnson - 8 transactions
  { userId: 'user-002-sarah-johnson', description: 'Salary', amount: 65000, type: 'income', category: 'cat_income', date: '2026-04-15' },
  { userId: 'user-002-sarah-johnson', description: 'Grocery Shopping', amount: 4200, type: 'expense', category: 'cat_food', date: '2026-04-20' },
  { userId: 'user-002-sarah-johnson', description: 'Medical Checkup', amount: 3500, type: 'expense', category: 'cat_health', date: '2026-04-18' },
  { userId: 'user-002-sarah-johnson', description: 'Flight Ticket', amount: 8500, type: 'expense', category: 'cat_travel', date: '2026-04-12' },
  { userId: 'user-002-sarah-johnson', description: 'Online Course', amount: 5000, type: 'expense', category: 'cat_education', date: '2026-04-08' },
  { userId: 'user-002-sarah-johnson', description: 'Bonus', amount: 25000, type: 'income', category: 'cat_income', date: '2026-04-01' },

  // Emily Brown - 5 transactions
  { userId: 'user-004-emily-brown', description: 'Initial Salary', amount: 55000, type: 'income', category: 'cat_income', date: '2026-04-23' },
  { userId: 'user-004-emily-brown', description: 'Welcome Lunch', amount: 850, type: 'expense', category: 'cat_food', date: '2026-04-23' },
  { userId: 'user-004-emily-brown', description: 'Work Desk Setup', amount: 8000, type: 'expense', category: 'cat_shopping', date: '2026-04-22' },
];

// Add transactions
demoTransactions.forEach(t => {
  const transaction = {
    id: uuidv4(),
    userId: t.userId,
    description: t.description,
    amount: t.amount,
    type: t.type,
    categoryId: t.category,
    date: t.date + 'T' + Math.floor(Math.random() * 24) + ':' + Math.floor(Math.random() * 60) + ':00.000Z',
    notes: '',
    tags: [],
    autoCategorized: false,
    createdAt: new Date(t.date).toISOString()
  };
  db.transactions.push(transaction);
});

// Write updated db.json
fs.writeFileSync('./db.json', JSON.stringify(db, null, 2));
console.log('Added ' + demoTransactions.length + ' demo transactions');
