import { useEffect, useState, useCallback } from 'react';
import { getBudgetGoals, addBudgetGoal, deleteBudgetGoal, getSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } from '../../api/budget.js';
import { getCategories } from '../../api/categories.js';

const fmt = n => `₹${Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0})}`;

export default function GoalsPage() {
  const [budgets, setBudgets] = useState([]);
  const [savings, setSavings] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showSavingsModal, setShowSavingsModal] = useState(false);
  const [editSavings, setEditSavings] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, s, c] = await Promise.all([getBudgetGoals(), getSavingsGoals(), getCategories()]);
      setBudgets(b); setSavings(s); setCats(c);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getCat = id => cats.find(c => c.id === id);

  function BudgetModal({ onClose }) {
    const [form, setForm] = useState({ categoryId:'', amount:'', period:'monthly' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const submit = async e => {
      e.preventDefault(); setError(''); setLoading(true);
      try { await addBudgetGoal({ ...form, amount: Number(form.amount) }); onClose(); load(); }
      catch(err) { setError(err.error||'Failed'); }
      finally { setLoading(false); }
    };
    return (
      <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
        <div className="modal slide-up">
          <div className="modal-header">
            <div className="modal-title">Set Budget Goal</div>
            <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
          </div>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.categoryId} onChange={e => setForm({...form, categoryId:e.target.value})} required>
                <option value="">Select category…</option>
                {cats.filter(c => c.id !== 'cat_income').map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Budget Amount (₹)</label>
                <input className="form-input" type="number" min="1" placeholder="5000" value={form.amount}
                  onChange={e => setForm({...form, amount:e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Period</label>
                <select className="form-select" value={form.period} onChange={e => setForm({...form, period:e.target.value})}>
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
            </div>
            {error && <div className="alert alert-error">⚠ {error}</div>}
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>Save Budget</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function SavingsModal({ onClose, edit }) {
    const [form, setForm] = useState(edit || { name:'', targetAmount:'', currentAmount:'0', targetDate:'' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const submit = async e => {
      e.preventDefault(); setError(''); setLoading(true);
      try {
        if (edit) await updateSavingsGoal(edit.id, { ...form, targetAmount:Number(form.targetAmount), currentAmount:Number(form.currentAmount) });
        else await addSavingsGoal({ ...form, targetAmount:Number(form.targetAmount), currentAmount:Number(form.currentAmount) });
        onClose(); load();
      } catch(err) { setError(err.error||'Failed'); }
      finally { setLoading(false); }
    };
    return (
      <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
        <div className="modal slide-up">
          <div className="modal-header">
            <div className="modal-title">{edit?'Edit Savings Goal':'New Savings Goal'}</div>
            <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
          </div>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="form-group">
              <label className="form-label">Goal Name</label>
              <input className="form-input" placeholder="e.g. Emergency Fund, Trip to Goa" value={form.name}
                onChange={e => setForm({...form, name:e.target.value})} required />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Target Amount (₹)</label>
                <input className="form-input" type="number" min="1" placeholder="100000" value={form.targetAmount}
                  onChange={e => setForm({...form, targetAmount:e.target.value})} required />
              </div>
              <div className="form-group">
                <label className="form-label">Saved So Far (₹)</label>
                <input className="form-input" type="number" min="0" placeholder="0" value={form.currentAmount}
                  onChange={e => setForm({...form, currentAmount:e.target.value})} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Target Date (optional)</label>
              <input className="form-input" type="date" value={form.targetDate}
                onChange={e => setForm({...form, targetDate:e.target.value})} />
            </div>
            {error && <div className="alert alert-error">⚠ {error}</div>}
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>{edit?'Update':'Create'} Goal</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {showBudgetModal  && <BudgetModal  onClose={() => setShowBudgetModal(false)} />}
      {showSavingsModal && <SavingsModal onClose={() => { setShowSavingsModal(false); setEditSavings(null); }} edit={editSavings} />}

      <div className="page-header">
        <div><div className="page-title">Goals & Budgets</div><div className="page-subtitle">Set and track your financial targets</div></div>
        <div style={{ display:'flex', gap:10 }}>
          <button className="btn btn-secondary" onClick={() => setShowBudgetModal(true)}>+ Budget Goal</button>
          <button className="btn btn-primary" onClick={() => { setEditSavings(null); setShowSavingsModal(true); }}>+ Savings Goal</button>
        </div>
      </div>

      {/* Budget Goals */}
      <div style={{ marginBottom:32 }}>
        <div className="section-title">💰 Budget Goals (This Month)</div>
        {loading ? <div className="loading-screen" style={{ minHeight:100 }}><div className="spinner"/></div> :
         budgets.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">🎯</div><div className="empty-state-text">No budget goals set. Create one to track your spending limits.</div></div>
        ) : (
          <div className="grid-3">
            {budgets.map(b => {
              const cat = getCat(b.categoryId);
              const pct = b.pct || 0;
              const over = pct >= 100;
              const barColor = over ? 'var(--red)' : pct > 75 ? 'var(--amber)' : 'var(--green)';
              return (
                <div key={b.id} className="card">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontSize:20 }}>{cat?.icon || '📦'}</span>
                      <div>
                        <div style={{ fontSize:14, fontWeight:600 }}>{cat?.name || b.categoryId}</div>
                        <div style={{ fontSize:11, color:'var(--text-muted)' }}>{b.period}</div>
                      </div>
                    </div>
                    <button className="btn btn-ghost btn-icon" onClick={async()=>{ if(window.confirm('Delete budget?')) { await deleteBudgetGoal(b.id); load(); } }}>🗑</button>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:8 }}>
                    <span style={{ color:'var(--text-secondary)' }}>Spent: <b style={{ color:barColor }}>{fmt(b.spent)}</b></span>
                    <span style={{ color:'var(--text-muted)' }}>of {fmt(b.amount)}</span>
                  </div>
                  <div className="progress-bar" style={{ height:8 }}>
                    <div className="progress-fill" style={{ width:`${Math.min(pct,100)}%`, background:barColor }}/>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginTop:8, fontSize:12 }}>
                    <span style={{ color:barColor, fontWeight:600 }}>{pct}% used</span>
                    {over ? <span style={{ color:'var(--red)', fontWeight:600 }}>Over by {fmt(b.spent - b.amount)}</span>
                          : <span style={{ color:'var(--green)' }}>{fmt(b.remaining)} left</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Savings Goals */}
      <div>
        <div className="section-title">🏦 Savings Goals</div>
        {savings.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">🏦</div><div className="empty-state-text">No savings goals yet. Set a target to start saving!</div></div>
        ) : (
          <div className="grid-3">
            {savings.map(g => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              const remaining = Math.max(0, g.targetAmount - g.currentAmount);
              let monthsLeft = null;
              if (g.targetDate) {
                const diff = Math.ceil((new Date(g.targetDate) - new Date()) / (1000*60*60*24*30));
                monthsLeft = diff > 0 ? diff : 0;
              }
              return (
                <div key={g.id} className="card">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                    <div>
                      <div style={{ fontSize:14, fontWeight:700 }}>{g.name}</div>
                      {g.targetDate && <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Target: {new Date(g.targetDate).toLocaleDateString('en-IN',{month:'short',year:'numeric'})}</div>}
                    </div>
                    <div style={{ display:'flex', gap:4 }}>
                      <button className="btn btn-ghost btn-icon" onClick={() => { setEditSavings({...g, targetDate:g.targetDate?.split('T')[0]||''}); setShowSavingsModal(true); }}>✏</button>
                      <button className="btn btn-danger btn-icon" onClick={async()=>{ if(window.confirm('Delete?')) { await deleteSavingsGoal(g.id); load(); } }}>🗑</button>
                    </div>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:8 }}>
                    <span style={{ color:'var(--green)', fontWeight:600 }}>{fmt(g.currentAmount)}</span>
                    <span style={{ color:'var(--text-muted)' }}>of {fmt(g.targetAmount)}</span>
                  </div>
                  <div className="progress-bar" style={{ height:8 }}>
                    <div className="progress-fill" style={{ width:`${pct}%`, background:'linear-gradient(90deg,#10b981,#3b82f6)' }}/>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginTop:8, fontSize:12 }}>
                    <span style={{ color:'var(--blue)', fontWeight:600 }}>{pct}% reached</span>
                    <span style={{ color:'var(--text-muted)' }}>{fmt(remaining)} remaining</span>
                  </div>
                  {monthsLeft !== null && remaining > 0 && (
                    <div style={{ marginTop:10, padding:'8px 12px', background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', fontSize:12, color:'var(--text-secondary)' }}>
                      📅 {monthsLeft} months left → Save ~{fmt(monthsLeft > 0 ? remaining/monthsLeft : remaining)}/month
                    </div>
                  )}
                  {pct >= 100 && (
                    <div style={{ marginTop:10, padding:'8px 12px', background:'var(--green-glow)', borderRadius:'var(--radius-sm)', fontSize:12, color:'var(--green)', fontWeight:600, textAlign:'center' }}>
                      🎉 Goal Achieved!
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
