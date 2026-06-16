import { useEffect, useState, useCallback } from 'react';
import { getAccounts, createAccount, updateAccount, deleteAccount } from '../../api/accounts.js';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const ACCOUNT_TYPES = {
  savings: 'Savings',
  checking: 'Checking',
  investment: 'Investment',
  credit: 'Credit Card',
  loan: 'Loan',
  other: 'Other'
};

const ICONS = ['🏦', '💳', '💰', '📈', '🏧', '💵'];
const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

function Modal({ onClose, onSave, editAccount }) {
  const [form, setForm] = useState(editAccount || { name: '', type: 'savings', icon: '🏦', color: '#3B82F6', balance: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (editAccount) await updateAccount(editAccount.id, form);
      else await createAccount(form);
      onSave();
    } catch(err) { setError(err.error || 'Failed to save'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal slide-up">
        <div className="modal-header">
          <div className="modal-title">{editAccount ? 'Edit Account' : 'Add New Account'}</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Account Name</label>
            <input className="form-input" placeholder="e.g. Salary Account" value={form.name}
              onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                {Object.entries(ACCOUNT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Balance (₹)</label>
              <input className="form-input" type="number" step="0.01" placeholder="0" value={form.balance}
                onChange={e => setForm({...form, balance: parseFloat(e.target.value) || 0})} />
            </div>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Icon</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {ICONS.map(icon => (
                  <button key={icon} type="button" onClick={() => setForm({...form, icon})}
                    style={{ fontSize: 24, padding: 8, border: form.icon === icon ? '2px solid var(--primary)' : '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', background: 'transparent' }}>
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {COLORS.map(color => (
                  <div key={color} onClick={() => setForm({...form, color})}
                    style={{ width: 32, height: 32, backgroundColor: color, borderRadius: 8, cursor: 'pointer', border: form.color === color ? '2px solid var(--text)' : '1px solid var(--border)' }} />
                ))}
              </div>
            </div>
          </div>
          {error && <div className="alert alert-error">⚠ {error}</div>}
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><div className="spinner" style={{width:14,height:14}}/> Saving…</> : 'Save Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editAccount, setEditAccount] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const accs = await getAccounts();
      setAccounts(accs);
    } catch(e) { console.error(e); setError('Failed to load accounts'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this account?')) return;
    try {
      await deleteAccount(id);
      await load();
    } catch(err) { alert(err.error || 'Failed to delete account'); }
  };

  const handleEdit = (acc) => {
    setEditAccount(acc);
    setShowModal(true);
  };

  const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Financial Accounts</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Manage multiple accounts for better financial tracking</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditAccount(null); setShowModal(true); }}>
          ➕ New Account
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: 0.5 }}>
              Total Balance
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, marginTop: 8 }}>{fmt(totalBalance)}</div>
          </div>
          <div style={{ fontSize: 48 }}>💰</div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div className="spinner" />
        </div>
      ) : accounts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <p style={{ fontSize: 14 }}>No accounts yet. Create one to get started!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {accounts.map(acc => (
            <div key={acc.id} style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <div style={{ fontSize: 32 }}>{acc.icon}</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn btn-icon btn-sm" onClick={() => handleEdit(acc)}>✏️</button>
                  <button className="btn btn-icon btn-sm" onClick={() => handleDelete(acc.id)}>🗑️</button>
                </div>
              </div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 16 }}>{acc.name}</h3>
              <p style={{ margin: '0 0 12px 0', fontSize: 12, color: 'var(--text-muted)' }}>{ACCOUNT_TYPES[acc.type]}</p>
              <div style={{ fontSize: 20, fontWeight: 700, color: acc.balance >= 0 ? '#10B981' : '#EF4444' }}>
                {fmt(acc.balance)}
              </div>
              <p style={{ margin: '8px 0 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                Created {new Date(acc.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {showModal && <Modal onClose={() => { setShowModal(false); setEditAccount(null); }} onSave={() => { setShowModal(false); setEditAccount(null); load(); }} editAccount={editAccount} />}
    </div>
  );
}
