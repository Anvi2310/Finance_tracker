# FinTrack — Smart Personal Finance & Investment Management Platform

A production-grade fintech application that combines personal finance tracking with stock brokerage integration. Built with a premium dark-mode UI, auto-categorization engine, health scoring, and predictive analytics.

---

## 🏗 Architecture

```
fintech-platform/
├── backend/                 # Express.js REST API
│   ├── src/
│   │   ├── config/          # Database setup (LowDB)
│   │   ├── middleware/      # JWT auth, error handler
│   │   ├── modules/         # Feature modules
│   │   │   ├── auth/        # Register, login, profile, lockout
│   │   │   ├── transactions/# CRUD + auto-categorize
│   │   │   ├── categories/  # Category rules management
│   │   │   ├── budget/      # Budget & savings goals
│   │   │   ├── portfolio/   # Holdings, trades, market quotes
│   │   │   └── insights/    # Health score, predictions, analytics
│   │   └── services/        # Business logic
│   │       ├── categorizer.js  # Rule-based auto-categorization
│   │       ├── healthScore.js  # Financial health scoring (0–100)
│   │       └── insights.js     # Recommendations, predictions
│   └── data/
│       ├── db.json          # JSON database
│       └── seed.js          # Demo data seeder
├── frontend/                # React + Vite SPA
│   └── src/
│       ├── api/             # Axios API client layer
│       ├── components/      # Sidebar, Topbar, layout
│       ├── pages/           # 7 full screens
│       ├── store/           # Zustand auth store
│       └── index.css        # Premium design system
├── Dockerfile               # Multi-stage production build
├── docker-compose.yml       # One-command deployment
└── README.md
```

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Auto-Categorization** | Rule-based engine (32+ keyword rules) maps transactions to categories |
| **Financial Health Score** | 0–100 score based on savings ratio, spending control, investment activity |
| **Smart Recommendations** | Budget tips, overspending alerts, investment suggestions |
| **Predictive Spending** | Estimates next month expenses from 3-month rolling average |
| **Subscription Tracking** | Detects recurring expenses automatically |
| **Stock Portfolio** | Mock broker integration (Zerodha/Upstox), P&L, live quotes |
| **Goal-Based Budgeting** | Set category budgets, track progress, monthly savings plans |
| **Secure Auth** | JWT tokens, bcrypt passwords, login attempt lockout (max 3 tries) |
| **Data Isolation** | Strict per-user data separation, no cross-user leakage |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm

### 1. Backend Setup
```bash
cd backend
npm install
npm run seed        # Populate demo data
npm run dev         # Starts on http://localhost:4000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev         # Starts on http://localhost:5173
```

### 3. Login
Open `http://localhost:5173` and sign in:
- **Email:** `demo@fintrack.app`
- **Password:** `demo123`

Or register a new account!

---

## 🐳 Docker Deployment

```bash
docker-compose up --build -d
# App available at http://localhost:4000
```

---

## 🔗 API Reference

All endpoints require `Authorization: Bearer <token>` header (except auth).

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login (3-attempt lockout) |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### Transactions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | List (with filters, pagination) |
| POST | `/api/transactions` | Add (auto-categorizes) |
| PUT | `/api/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | Delete |
| GET | `/api/transactions/summary` | Monthly income/expense breakdown |
| POST | `/api/transactions/recategorize` | Re-run categorizer on all |

### Categories
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/categories` | All categories |
| GET | `/api/categories/rules` | Category rules |
| POST | `/api/categories/rules` | Add custom rule |
| DELETE | `/api/categories/rules/:id` | Delete rule |

### Budget & Goals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/budget/goals` | Budget goals (with spending) |
| POST | `/api/budget/goals` | Set budget goal |
| DELETE | `/api/budget/goals/:id` | Delete |
| GET | `/api/budget/savings` | Savings goals |
| POST | `/api/budget/savings` | Create savings goal |
| PUT | `/api/budget/savings/:id` | Update |
| DELETE | `/api/budget/savings/:id` | Delete |

### Portfolio
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolio/holdings` | Holdings with live P&L |
| POST | `/api/portfolio/holdings` | Add/update holding |
| DELETE | `/api/portfolio/holdings/:id` | Remove |
| GET | `/api/portfolio/transactions` | Trade history |
| POST | `/api/portfolio/transactions` | Record trade |
| GET | `/api/portfolio/market` | Live market quotes |

### Insights
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/insights` | Full insights payload |
| GET | `/api/insights/networth` | Net worth breakdown |

---

## 🎨 UI Screens

1. **Dashboard** — Net worth hero, health score ring, income/expense chart, top holdings, recommendations, money split
2. **Transactions** — Add/edit/delete, auto-categorization badges, search & filter, summary cards
3. **Portfolio** — Holdings table, allocation pie chart, trade history, live market quotes
4. **Insights** — Health score breakdown, 6-month trend, spending predictions, recurring detection
5. **Goals** — Budget tracking with progress bars, savings goals with monthly plans
6. **Profile** — Avatar, edit name/currency, broker connection status, account info
7. **Login** — Register/sign-in toggle, error messages, JWT security

---

## 🔐 Security

- **JWT Authentication**: Signed tokens with configurable expiry
- **Password Hashing**: bcrypt with 12 salt rounds
- **Login Lockout**: Max 3 failed attempts, 15-minute cooldown
- **Rate Limiting**: Global (200/15min) + Auth-specific (20/15min)
- **Helmet**: Secure HTTP headers
- **Data Isolation**: Every query filters by `userId`

---

## ⚙️ Auto-Categorization Rules

| Keywords | Category |
|----------|----------|
| swiggy, zomato, dominos, mcdonalds, kfc, burger king | Food & Dining |
| uber, ola, rapido, metro | Travel |
| amazon, flipkart, myntra, meesho | Shopping |
| zerodha, upstox, groww, nifty | Investment |
| netflix, hotstar, spotify, prime | Subscriptions |
| electricity, water, broadband | Utilities |
| salary, income, credit | Income |
| hospital, pharmacy | Health |
| udemy, coursera | Education |

Users can add custom rules that take priority over global rules.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, Recharts, Zustand, Axios, Lucide Icons |
| Backend | Node.js, Express 4, LowDB 7, Zod, JWT, bcrypt |
| Design | Custom CSS, Inter font, dark mode, glassmorphism |
| Deployment | Docker, multi-stage build |

---

## 📄 License

MIT
