import { useEffect, useState, useCallback } from 'react';
import { getHoldings, addHolding, deleteHolding, getMarketQuotes, addPortfolioTxn, getPortfolioTxns } from '../../api/portfolio.js';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

const fmt = n => `₹${Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2})}`;
const COLORS = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#ec4899','#6b7280','#f97316'];

function AddHoldingModal({ onClose, onSave }) {
  const [form, setForm] = useState({ symbol:'', quantity:'', avgPrice:'', type:'stock' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const SUGGESTIONS = ['RELIANCE','TCS','INFY','HDFCBANK','WIPRO','ZOMATO','NIFTY50','GOLDBEES'];

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await addHolding({ ...form, quantity: Number(form.quantity), avgPrice: Number(form.avgPrice) }); onSave(); }
    catch(err) { setError(err.error || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal slide-up">
        <div className="modal-header">
          <div className="modal-title">Add Holding</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div className="form-group">
            <label className="form-label">Symbol</label>
            <input className="form-input" placeholder="e.g. RELIANCE, TCS" value={form.symbol}
              onChange={e => setForm({...form, symbol: e.target.value.toUpperCase()})} required />
            <div style={{ display:'flex', gap:6, marginTop:8, flexWrap:'wrap' }}>
              {SUGGESTIONS.map(s => (
                <button key={s} type="button" className="chip" onClick={() => setForm({...form, symbol:s})} style={{ fontSize:11 }}>{s}</button>
              ))}
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Quantity</label>
              <input className="form-input" type="number" min="0.001" step="0.001" placeholder="10" value={form.quantity}
                onChange={e => setForm({...form, quantity:e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Avg Buy Price (₹)</label>
              <input className="form-input" type="number" min="0.01" step="0.01" placeholder="1500.00" value={form.avgPrice}
                onChange={e => setForm({...form, avgPrice:e.target.value})} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Type</label>
            <select className="form-select" value={form.type} onChange={e => setForm({...form, type:e.target.value})}>
              <option value="stock">Stock</option>
              <option value="mutual_fund">Mutual Fund</option>
              <option value="etf">ETF</option>
              <option value="crypto">Crypto</option>
            </select>
          </div>
          {error && <div className="alert alert-error">⚠ {error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <div className="spinner" style={{width:14,height:14}}/> : 'Add Holding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const [data, setData] = useState(null);
  const [txns, setTxns] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState('holdings');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [h, t, q] = await Promise.all([getHoldings(), getPortfolioTxns(), getMarketQuotes()]);
      setData(h); setTxns(t); setQuotes(q);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="loading-screen"><div className="spinner spinner-lg"/></div>;

  const { holdings=[], summary={} } = data || {};
  const pieData = holdings.map(h => ({ name: h.symbol, value: h.currentValue }));

  return (
    <div className="fade-in">
      {showModal && <AddHoldingModal onClose={() => setShowModal(false)} onSave={() => { setShowModal(false); load(); }} />}

      <div className="page-header">
        <div>
          <div className="page-title">Portfolio</div>
          <div className="page-subtitle">Zerodha / Upstox integration (mock mode)</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Holding</button>
      </div>

      {/* Summary */}
      <div className="grid-4" style={{ marginBottom:24 }}>
        {[
          { label:'Invested Value', value:fmt(summary.totalInvested), color:'var(--blue)' },
          { label:'Current Value',  value:fmt(summary.totalCurrentValue), color:'var(--text-primary)' },
          { label:'Total P&L',      value:fmt(summary.totalPnl), color: summary.totalPnl>=0?'var(--green)':'var(--red)' },
          { label:'Return %',       value:`${summary.totalPnlPct>=0?'+':''}${summary.totalPnlPct?.toFixed(2)}%`, color: summary.totalPnlPct>=0?'var(--green)':'var(--red)' }
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color:s.color, fontSize:20 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:24, marginBottom:24 }}>
        {/* Holdings table */}
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          <div style={{ display:'flex', gap:12, padding:'20px 20px 0' }}>
            <div className="section-title" style={{ margin:0 }}>Holdings</div>
          </div>
          <div className="chip-tabs" style={{ padding:'12px 20px' }}>
            {['holdings','transactions'].map(t => (
              <button key={t} className={`chip${activeTab===t?' active':''}`} onClick={() => setActiveTab(t)}>
                {t.charAt(0).toUpperCase()+t.slice(1)}
              </button>
            ))}
          </div>
          {activeTab === 'holdings' ? (
            holdings.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No holdings yet. Add your first stock.</div></div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Symbol</th><th>Qty</th><th>Avg Price</th><th>LTP</th><th>Current Val</th><th>P&L</th><th></th></tr></thead>
                  <tbody>
                    {holdings.map(h => (
                      <tr key={h.id}>
                        <td>
                          <div style={{ fontWeight:600 }}>{h.symbol}</div>
                          <div style={{ fontSize:11, color:'var(--text-muted)' }}>{h.type}</div>
                        </td>
                        <td>{h.quantity}</td>
                        <td>{fmt(h.avgPrice)}</td>
                        <td>
                          {fmt(h.currentPrice)}
                          <div style={{ fontSize:11, color: h.dayChange>=0?'var(--green)':'var(--red)' }}>{h.dayChange>=0?'+':''}{h.dayChange}%</div>
                        </td>
                        <td style={{ fontWeight:600 }}>{fmt(h.currentValue)}</td>
                        <td>
                          <div style={{ color: h.pnl>=0?'var(--green)':'var(--red)', fontWeight:600 }}>{h.pnl>=0?'+':''}{fmt(h.pnl)}</div>
                          <div style={{ fontSize:11, color: h.pnlPct>=0?'var(--green)':'var(--red)' }}>{h.pnlPct>=0?'+':''}{h.pnlPct?.toFixed(2)}%</div>
                        </td>
                        <td><button className="btn btn-danger btn-sm" onClick={async()=>{ if(window.confirm('Remove holding?')) { await deleteHolding(h.id); load(); } }}>🗑</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            txns.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🧾</div><div className="empty-state-text">No trade history.</div></div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Symbol</th><th>Type</th><th>Qty</th><th>Price</th><th>Total</th><th>Date</th></tr></thead>
                  <tbody>
                    {txns.map(t => (
                      <tr key={t.id}>
                        <td style={{ fontWeight:600 }}>{t.symbol}</td>
                        <td><span className={`badge ${t.type==='buy'?'badge-green':'badge-red'}`}>{t.type.toUpperCase()}</span></td>
                        <td>{t.quantity}</td>
                        <td>{fmt(t.price)}</td>
                        <td style={{ fontWeight:600 }}>{fmt(t.total)}</td>
                        <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{new Date(t.date).toLocaleDateString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>

        {/* Pie chart */}
        <div className="card">
          <div className="section-title">Allocation</div>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={v => fmt(v)} contentStyle={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', borderRadius:8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:12 }}>
                {pieData.map((d, i) => (
                  <div key={d.name} style={{ display:'flex', alignItems:'center', gap:8, fontSize:13 }}>
                    <div style={{ width:10, height:10, borderRadius:'50%', background:COLORS[i%COLORS.length], flexShrink:0 }}/>
                    <span style={{ color:'var(--text-secondary)', flex:1 }}>{d.name}</span>
                    <span style={{ fontWeight:600 }}>{fmt(d.value)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state" style={{ padding:'24px' }}><div style={{ fontSize:32 }}>🥧</div><div style={{ fontSize:13, color:'var(--text-muted)' }}>Add holdings to see allocation</div></div>
          )}
        </div>
      </div>

      {/* Market Quotes */}
      <div className="card">
        <div className="section-title">📡 Live Market (Mock)</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px,1fr))', gap:12 }}>
          {quotes.slice(0,8).map(q => (
            <div key={q.symbol} style={{ padding:'14px', background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)' }}>
              <div style={{ fontSize:13, fontWeight:700 }}>{q.symbol}</div>
              <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:6 }}>{q.name}</div>
              <div style={{ fontSize:16, fontWeight:700 }}>{fmt(q.ltp)}</div>
              <div style={{ fontSize:12, color: q.change>=0?'var(--green)':'var(--red)' }}>{q.change>=0?'+':''}{q.change}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
