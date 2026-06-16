import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';

const router = express.Router();

// Mock stock data for demo (replaces real broker API in BROKER_MODE=mock)
const MOCK_STOCKS = {
  'RELIANCE': { name: 'Reliance Industries', ltp: 2850.45, change: 1.2 },
  'TCS':      { name: 'Tata Consultancy Services', ltp: 3920.10, change: -0.8 },
  'INFY':     { name: 'Infosys', ltp: 1456.75, change: 2.1 },
  'HDFCBANK': { name: 'HDFC Bank', ltp: 1672.30, change: 0.4 },
  'WIPRO':    { name: 'Wipro', ltp: 498.60, change: -1.5 },
  'ZOMATO':   { name: 'Zomato', ltp: 212.45, change: 3.8 },
  'PAYTM':    { name: 'Paytm (One97)', ltp: 598.20, change: -2.3 },
  'NIFTY50':  { name: 'Nifty 50 Index Fund', ltp: 22150.00, change: 0.6 },
  'SENSEX':   { name: 'BSE Sensex ETF', ltp: 73200.00, change: 0.5 },
  'GOLDBEES': { name: 'Gold BeES ETF', ltp: 58.75, change: 0.2 }
};

function getLtp(symbol) {
  const stock = MOCK_STOCKS[symbol.toUpperCase()];
  if (!stock) return null;
  // Add small random fluctuation for realism
  const jitter = (Math.random() - 0.5) * 0.02;
  return { ...stock, ltp: +(stock.ltp * (1 + jitter)).toFixed(2) };
}

// GET /api/portfolio/holdings
router.get('/holdings', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const holdings = db.data.portfolioHoldings.filter(h => h.userId === req.user.id);

    const enriched = holdings.map(h => {
      const live = getLtp(h.symbol);
      const currentPrice = live ? live.ltp : h.avgPrice;
      const currentValue = currentPrice * h.quantity;
      const investedValue = h.avgPrice * h.quantity;
      const pnl = currentValue - investedValue;
      const pnlPct = investedValue > 0 ? (pnl / investedValue) * 100 : 0;
      return {
        ...h,
        currentPrice,
        currentValue: +currentValue.toFixed(2),
        investedValue: +investedValue.toFixed(2),
        pnl: +pnl.toFixed(2),
        pnlPct: +pnlPct.toFixed(2),
        dayChange: live ? live.change : 0,
        stockName: live ? live.name : h.symbol
      };
    });

    const totalInvested = enriched.reduce((s, h) => s + h.investedValue, 0);
    const totalCurrent  = enriched.reduce((s, h) => s + h.currentValue, 0);
    const totalPnl      = totalCurrent - totalInvested;

    res.json({
      holdings: enriched,
      summary: {
        totalInvested: +totalInvested.toFixed(2),
        totalCurrentValue: +totalCurrent.toFixed(2),
        totalPnl: +totalPnl.toFixed(2),
        totalPnlPct: totalInvested > 0 ? +((totalPnl / totalInvested) * 100).toFixed(2) : 0
      }
    });
  } catch (err) { next(err); }
});

// POST /api/portfolio/holdings — add/update holding
router.post('/holdings', authenticate, async (req, res, next) => {
  try {
    const { symbol, quantity, avgPrice, type = 'stock' } = req.body;
    if (!symbol || !quantity || !avgPrice)
      return res.status(400).json({ error: 'symbol, quantity and avgPrice are required.' });

    await db.read();
    let holding = db.data.portfolioHoldings.find(
      h => h.userId === req.user.id && h.symbol.toUpperCase() === symbol.toUpperCase()
    );

    if (holding) {
      // Average the cost
      const totalQty = holding.quantity + Number(quantity);
      const totalCost = holding.avgPrice * holding.quantity + Number(avgPrice) * Number(quantity);
      holding.avgPrice = +(totalCost / totalQty).toFixed(2);
      holding.quantity = totalQty;
      holding.updatedAt = new Date().toISOString();
    } else {
      holding = {
        id: uuidv4(),
        userId: req.user.id,
        symbol: symbol.toUpperCase(),
        quantity: Number(quantity),
        avgPrice: Number(avgPrice),
        type,
        createdAt: new Date().toISOString()
      };
      db.data.portfolioHoldings.push(holding);
    }

    await db.write();
    res.status(201).json(holding);
  } catch (err) { next(err); }
});

// DELETE /api/portfolio/holdings/:id
router.delete('/holdings/:id', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const idx = db.data.portfolioHoldings.findIndex(h => h.id === req.params.id && h.userId === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'Holding not found.' });
    db.data.portfolioHoldings.splice(idx, 1);
    await db.write();
    res.json({ message: 'Holding removed.' });
  } catch (err) { next(err); }
});

// GET /api/portfolio/transactions
router.get('/transactions', authenticate, async (req, res, next) => {
  try {
    await db.read();
    const txns = db.data.portfolioTransactions
      .filter(t => t.userId === req.user.id)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(txns);
  } catch (err) { next(err); }
});

// POST /api/portfolio/transactions
router.post('/transactions', authenticate, async (req, res, next) => {
  try {
    const { symbol, type, quantity, price, date } = req.body;
    if (!symbol || !type || !quantity || !price)
      return res.status(400).json({ error: 'symbol, type, quantity and price are required.' });
    if (!['buy', 'sell'].includes(type))
      return res.status(400).json({ error: 'type must be buy or sell.' });

    await db.read();
    const txn = {
      id: uuidv4(),
      userId: req.user.id,
      symbol: symbol.toUpperCase(),
      type,
      quantity: Number(quantity),
      price: Number(price),
      total: +(Number(quantity) * Number(price)).toFixed(2),
      date: date || new Date().toISOString(),
      createdAt: new Date().toISOString()
    };
    db.data.portfolioTransactions.push(txn);
    await db.write();
    res.status(201).json(txn);
  } catch (err) { next(err); }
});

// GET /api/portfolio/market — live quotes for tracked symbols
router.get('/market', authenticate, async (req, res, next) => {
  try {
    const { symbols } = req.query;
    const list = symbols ? symbols.split(',') : Object.keys(MOCK_STOCKS);
    const quotes = list.map(s => {
      const data = getLtp(s);
      return data ? { symbol: s.toUpperCase(), ...data } : null;
    }).filter(Boolean);
    res.json(quotes);
  } catch (err) { next(err); }
});

export default router;
