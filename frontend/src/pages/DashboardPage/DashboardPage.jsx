import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getNetWorth, getInsights } from '../../api/insights.js';
import { getSummary } from '../../api/transactions.js';
import { getHoldings } from '../../api/portfolio.js';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtPct = n => `${n >= 0 ? '+' : ''}${Number(n || 0).toFixed(2)}%`;

export default function DashboardPage() {
  const [netWorth, setNetWorth] = useState(null);
  const [summary, setSummary] = useState(null);
  const [insights, setInsights] = useState(null);
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const now = new Date();
      const [nw, ins, sum, port] = await Promise.all([
        getNetWorth(),
        getInsights(),
        getSummary({ month: now.getMonth() + 1, year: now.getFullYear() }),
        getHoldings()
      ]);
      setNetWorth(nw); setInsights(ins); setSummary(sum); setPortfolio(port);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg"/><span>Loading dashboard…</span></div>;

  const score = insights?.healthScore?.score || 0;
  const scoreColor = insights?.healthScore?.color || 'var(--blue)';
  const trend = insights?.trend || [];

  return (
    <div className="fade-in">
      {/* ─── Net Worth Hero ─── */}
      <div style={{
        background: 'linear-gradient(135deg, #0f1e30 0%, #0a1628 100%)',
        border: '1px solid var(--border-light)', borderRadius: 'var(--radius)',
        padding: '28px 32px', marginBottom: 24,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20
      }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Total Net Worth</div>
          <div style={{ fontSize: 42, fontWeight: 800, background: 'linear-gradient(90deg,#10b981,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {fmt(netWorth?.netWorth)}
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              💰 Cash: <b style={{ color: 'var(--green)' }}>{fmt(netWorth?.cashBalance)}</b>
            </span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              📊 Portfolio: <b style={{ color: 'var(--blue)' }}>{fmt(netWorth?.portfolioValue)}</b>
            </span>
          </div>
        </div>
        {/* Health Score Ring */}
        <div style={{ textAlign: 'center' }}>
          <svg width={120} height={120} viewBox="0 0 120 120">
            <circle cx={60} cy={60} r={48} fill="none" stroke="var(--bg-elevated)" strokeWidth={10} />
            <circle cx={60} cy={60} r={48} fill="none" stroke={scoreColor} strokeWidth={10}
              strokeDasharray={`${(score / 100) * 301.6} 301.6`}
              strokeLinecap="round" transform="rotate(-90 60 60)"
              style={{ transition: 'stroke-dasharray 1s ease' }} />
            <text x={60} y={55} textAnchor="middle" fill="var(--text-primary)" fontSize={22} fontWeight={800}>{score}</text>
            <text x={60} y={72} textAnchor="middle" fill="var(--text-muted)" fontSize={11}>Health Score</text>
            <text x={60} y={88} textAnchor="middle" fill={scoreColor} fontSize={11} fontWeight={600}>{insights?.healthScore?.label}</text>
          </svg>
        </div>
      </div>

      {/* ─── Stat Cards ─── */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Income (Month)', value: fmt(summary?.income), icon: '📥', color: 'var(--green)', glow: 'var(--green-glow)' },
          { label: 'Expenses (Month)', value: fmt(summary?.expenses), icon: '📤', color: 'var(--red)', glow: 'var(--red-glow)' },
          { label: 'Balance', value: fmt(summary?.balance), icon: '💳', color: summary?.balance >= 0 ? 'var(--green)' : 'var(--red)', glow: summary?.balance >= 0 ? 'var(--green-glow)' : 'var(--red-glow)' },
          { label: 'Portfolio P&L', value: fmt(portfolio?.summary?.totalPnl), pct: fmtPct(portfolio?.summary?.totalPnlPct), icon: '📈', color: portfolio?.summary?.totalPnl >= 0 ? 'var(--green)' : 'var(--red)', glow: portfolio?.summary?.totalPnl >= 0 ? 'var(--green-glow)' : 'var(--red-glow)' }
        ].map(s => (
          <div key={s.label} className="stat-card" style={{ '--accent-glow': s.glow }}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            {s.pct && <div className="stat-sub" style={{ color: s.color }}>{s.pct}</div>}
            <div className="stat-icon">{s.icon}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Income vs Expenses Trend */}
          <div className="card">
            <div className="section-title">📈 Income vs Expenses (6 Months)</div>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trend} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                <defs>
                  <linearGradient id="gIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v/1000}k`} />
                <Tooltip formatter={(v) => [fmt(v), '']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }} />
                <Area type="monotone" dataKey="income"   stroke="#10b981" fill="url(#gIncome)"  strokeWidth={2} name="Income" />
                <Area type="monotone" dataKey="expenses" stroke="#ef4444" fill="url(#gExpense)" strokeWidth={2} name="Expenses" />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Spending by Category */}
          <div className="card">
            <div className="section-title">🗂 Spending Distribution (Month)</div>
            {summary?.byCategory && Object.keys(summary.byCategory).length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Object.entries(summary.byCategory)
                  .sort(([,a],[,b]) => b - a)
                  .slice(0, 6)
                  .map(([catId, amt]) => {
                    const total = summary.expenses || 1;
                    const pct = Math.round((amt / total) * 100);
                    const catColors = { cat_food:'#f59e0b', cat_travel:'#8b5cf6', cat_shopping:'#ec4899', cat_investment:'#10b981', cat_subscriptions:'#3b82f6', cat_utilities:'#6b7280', cat_health:'#ef4444', cat_education:'#f97316', cat_other:'#9ca3af' };
                    const catLabels = { cat_food:'Food', cat_travel:'Travel', cat_shopping:'Shopping', cat_investment:'Investment', cat_subscriptions:'Subscriptions', cat_utilities:'Utilities', cat_health:'Health', cat_education:'Education', cat_other:'Other' };
                    const color = catColors[catId] || '#9ca3af';
                    return (
                      <div key={catId}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{catLabels[catId] || catId}</span>
                          <span style={{ fontWeight: 600 }}>{fmt(amt)} <span style={{ color: 'var(--text-muted)' }}>({pct}%)</span></span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="empty-state"><div className="empty-state-icon">📂</div><div className="empty-state-text">No expense data this month. Add transactions to see breakdown.</div></div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Top Holdings */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div className="section-title" style={{ margin: 0 }}>📊 Top Holdings</div>
              <Link to="/portfolio" className="btn btn-ghost btn-sm">View All →</Link>
            </div>
            {portfolio?.holdings?.length > 0 ? (
              <div className="scroll-list">
                {portfolio.holdings.slice(0, 5).map(h => (
                  <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{h.symbol}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{h.quantity} shares</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{fmt(h.currentValue)}</div>
                      <div style={{ fontSize: 11, color: h.pnlPct >= 0 ? 'var(--green)' : 'var(--red)' }}>
                        {fmtPct(h.pnlPct)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '24px' }}>
                <div style={{ fontSize: 32 }}>📈</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>No holdings yet.<br/><Link to="/portfolio" style={{ color: 'var(--blue)' }}>Add your first stock →</Link></div>
              </div>
            )}
          </div>

          {/* Smart Recommendations */}
          <div className="card">
            <div className="section-title">💡 Smart Recommendations</div>
            {insights?.recommendations?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {insights.recommendations.slice(0, 3).map((rec, i) => (
                  <div key={i} style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${rec.type === 'warning' ? 'var(--amber)' : rec.type === 'success' ? 'var(--green)' : 'var(--blue)'}` }}>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>{rec.icon} {rec.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{rec.message}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '24px' }}><div style={{ fontSize: 32 }}>💡</div><div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Add transactions to get recommendations</div></div>
            )}
          </div>

          {/* Spending split */}
          {insights?.split && (
            <div className="card">
              <div className="section-title">📊 Money Split</div>
              <div style={{ display: 'flex', gap: 12 }}>
                {[
                  { label: 'Spending', value: insights.split.expenses, color: 'var(--red)' },
                  { label: 'Saving', value: insights.split.savings, color: 'var(--green)' },
                  { label: 'Investing', value: insights.split.investments, color: 'var(--blue)' }
                ].map(s => (
                  <div key={s.label} style={{ flex: 1, textAlign: 'center', padding: '16px 8px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}%</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
