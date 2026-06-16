import { useEffect, useState, useCallback } from 'react';
import { getRecurringTransactions, createRecurringTransaction, updateRecurringTransaction, deleteRecurringTransaction, triggerRecurringTransaction } from '../../api/recurring.js';
import { getAccounts } from '../../api/accounts.js';
import { getCategoriesGrouped } from '../../api/categories.js';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const FREQUENCIES = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Biweekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly'
};

function Modal({ onClose, onSave, editRecurring, accounts, categories }) {
  const [form, setForm] = useState(editRecurring || {
    description: '',
    amount: '',
    type: 'expense',
    categoryId: 'cat_other',
    frequency: 'monthly',
    accountId: accounts[0]?.id || '',
    active: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (editRecurring) await updateRecurringTransaction(editRecurring.id, form);
      else await createRecurringTransaction(form);
      onSave();
    } catch(err) { setError(err.error || 'Failed to save'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal slide-up">
        <div className="modal-header">
          <div className="modal-title">{editRecurring ? 'Edit Recurring' : 'Add Recurring Transaction'}</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" placeholder="e.g. Monthly Netflix subscription" value={form.description}
              onChange={e => setForm({...form, description: e.target.value})} required />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Amount (₹)</label>
              <input className="form-input" type="number" min="1" step="0.01" value={form.amount}
                onChange={e => setForm({...form, amount: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})}>
                {categories.system && categories.system.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                {categories.custom && categories.custom.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Frequency</label>
              <select className="form-select" value={form.frequency} onChange={e => setForm({...form, frequency: e.target.value})}>
                {Object.entries(FREQUENCIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Account</label>
            <select className="form-select" value={form.accountId} onChange={e => setForm({...form, accountId: e.target.value})}>
              <option value="">-- None --</option>
              {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.icon} {acc.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" id="active" checked={form.active} onChange={e => setForm({...form, active: e.target.checked})} />
            <label htmlFor="active" style={{ margin: 0, cursor: 'pointer' }}>Active</label>
          </div>
          {error && <div className="alert alert-error">⚠ {error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><div className="spinner" style={{width:14,height:14}}/> Saving…</> : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RecurringPage() {
  const [recurring, setRecurring] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState({ system: [], custom: [] });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editRecurring, setEditRecurring] = useState(null);
  const [filter, setFilter] = useState('active');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, a, c] = await Promise.all([
        getRecurringTransactions(),
        getAccounts(),
        getCategoriesGrouped()
      ]);
      setRecurring(r);
      setAccounts(a);
      setCategories(c);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this recurring transaction?')) return;
    try {
      await deleteRecurringTransaction(id);
      await load();
    } catch(err) { alert(err.error || 'Failed to delete'); }
  };

  const handleTrigger = async (id) => {
    try {
      await triggerRecurringTransaction(id);
      alert('Recurring transaction triggered!');
      await load();
    } catch(err) { alert(err.error || 'Failed to trigger'); }
  };

  const handleEdit = (r) => {
    setEditRecurring(r);
    setShowModal(true);
  };

  const filtered = filter === 'active' ? recurring.filter(r => r.active) : filter === 'inactive' ? recurring.filter(r => !r.active) : recurring;

  const allCats = [...(categories.system || []), ...(categories.custom || [])];
  const getCatName = (id) => allCats.find(c => c.id === id)?.name || id;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Recurring Transactions</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Manage automatic income and expenses</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditRecurring(null); setShowModal(true); }}>
          ➕ New Recurring
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {['all', 'active', 'inactive'].map(f => (
          <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(f)} style={{ textTransform: 'capitalize' }}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <p>No recurring transactions. Create one to get started!</p>
        </div>
      ) : (
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ background: 'var(--background)', borderBottom: '1px solid var(--border)' }}>
              <tr>
                <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Description</th>
                <th style={{ padding: 12, textAlign: 'right', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Amount</th>
                <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Frequency</th>
                <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Next Due</th>
                <th style={{ padding: 12, textAlign: 'left', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: 12, textAlign: 'center', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border)', '&:hover': { background: 'var(--background)' } }}>
                  <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 500 }}>{r.description}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{getCatName(r.categoryId)}</div>
                  </td>
                  <td style={{ padding: 12, textAlign: 'right', borderBottom: '1px solid var(--border)', fontWeight: 600, color: r.type === 'income' ? '#10B981' : '#EF4444' }}>
                    {r.type === 'income' ? '+' : '-'} {fmt(r.amount)}
                  </td>
                  <td style={{ padding: 12, borderBottom: '1px solid var(--border)', fontSize: 14, textTransform: 'capitalize' }}>
                    {FREQUENCIES[r.frequency]}
                  </td>
                  <td style={{ padding: 12, borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                    {new Date(r.nextDueDate).toLocaleDateString()}
                  </td>
                  <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
                    <span style={{ background: r.active ? '#10B98177' : '#EF444477', color: r.active ? '#10B981' : '#EF4444', padding: '4px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>
                      {r.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: 12, textAlign: 'center', borderBottom: '1px solid var(--border)' }}>
                    <button className="btn btn-icon btn-sm" onClick={() => handleTrigger(r.id)} title="Trigger now">▶️</button>
                    <button className="btn btn-icon btn-sm" onClick={() => handleEdit(r)}>✏️</button>
                    <button className="btn btn-icon btn-sm" onClick={() => handleDelete(r.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <Modal onClose={() => { setShowModal(false); setEditRecurring(null); }} onSave={() => { setShowModal(false); setEditRecurring(null); load(); }} editRecurring={editRecurring} accounts={accounts} categories={categories} />}
    </div>
  );
}
