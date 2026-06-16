import { useEffect, useState, useCallback } from 'react';
import { getTransactions, addTransaction, deleteTransaction, updateTransaction, bulkReassignCategory, getSummary } from '../../api/transactions.js';
import { getCategories, createCategory } from '../../api/categories.js';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const QUICK_ICONS = ['📦', '🎓', '💼', '🏥', '🍴', '🎮', '📚', '🛫', '🏠', '💻', '👕', '🚗'];
const QUICK_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

function QuickAddCategoryModal({ onClose, onSave, transactionType }) {
  const [form, setForm] = useState({ name: '', icon: '📦', color: '#3B82F6', type: transactionType });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const newCat = await createCategory(form);
      onSave(newCat);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create category');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal slide-up" style={{ maxWidth: 400 }}>
        <div className="modal-header">
          <div className="modal-title">Quick Add Category</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Category Name</label>
            <input
              className="form-input"
              placeholder="e.g. Coffee, Subscriptions"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Icon</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {QUICK_ICONS.map(icon => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setForm({ ...form, icon })}
                  style={{
                    fontSize: 24,
                    padding: 8,
                    border: form.icon === icon ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    background: 'transparent'
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {QUICK_COLORS.map(color => (
                <div
                  key={color}
                  onClick={() => setForm({ ...form, color })}
                  style={{
                    width: 32,
                    height: 32,
                    backgroundColor: color,
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: form.color === color ? '2px solid var(--text)' : '1px solid var(--border)'
                  }}
                />
              ))}
            </div>
          </div>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Creating…' : 'Create & Use'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TransactionModal({ onClose, onSave, categories, editTxn }) {
  const [form, setForm] = useState(editTxn || { description: '', amount: '', type: 'expense', categoryId: '', date: new Date().toISOString().split('T')[0], notes: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [cats, setCats] = useState(categories);

  const submit = async e => {
    e.preventDefault(); 
    setError(''); 
    setLoading(true);
    try {
      if (editTxn) {
        await updateTransaction(editTxn.id, form);
      } else {
        await addTransaction({ ...form, amount: Number(form.amount) });
      }
      onSave();
    } catch(err) { 
      setError(err.response?.data?.error || err.error || 'Failed to save');
    } finally { 
      setLoading(false); 
    }
  };

  const handleNewCategoryCreated = (newCat) => {
    setCats([...cats, newCat]);
    setForm({ ...form, categoryId: newCat.id });
    setShowAddCategory(false);
  };

  return (
    <>
      <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !showAddCategory && onClose()}
        style={{ pointerEvents: showAddCategory ? 'none' : 'auto', zIndex: 1000 }}>
        <div className="modal slide-up">
          <div className="modal-header">
            <div className="modal-title">{editTxn ? 'Edit Transaction' : 'Add Transaction'}</div>
            <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
          </div>
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" placeholder="e.g. Swiggy order, Salary" value={form.description}
                onChange={e => setForm({...form, description: e.target.value})} required />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input className="form-input" type="number" min="1" step="0.01" placeholder="0.00" value={form.amount}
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
                <div style={{ display: 'flex', gap: 8 }}>
                  <select className="form-select" value={form.categoryId} onChange={e => setForm({...form, categoryId: e.target.value})} style={{ flex: 1 }}>
                    <option value="">Auto-detect</option>
                    {cats.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </select>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAddCategory(true)}
                    title="Add new category"
                    style={{ padding: '8px 12px' }}
                  >
                    ➕
                  </button>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Leave blank for auto-detection or click ➕ to create a new category
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={form.date?.split('T')[0]}
                  onChange={e => setForm({...form, date: e.target.value})} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <input className="form-input" placeholder="Any notes…" value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})} />
            </div>
            {error && <div className="alert alert-error">⚠ {error}</div>}
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <>Saving…</> : 'Save Transaction'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showAddCategory && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10001 }}>
          <QuickAddCategoryModal
            onClose={() => setShowAddCategory(false)}
            onSave={handleNewCategoryCreated}
            transactionType={form.type}
          />
        </div>
      )}
    </>
  );
}

function BulkReassignModal({ onClose, onSave, selectedTransactions, categories }) {
  const [newCategoryId, setNewCategoryId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    if (!newCategoryId) {
      setError('Please select a category');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await bulkReassignCategory(selectedTransactions, newCategoryId);
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reassign transactions');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal slide-up">
        <div className="modal-header">
          <div className="modal-title">Bulk Reassign Transactions</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Selected Transactions</label>
            <div style={{
              background: 'var(--surface)',
              padding: 12,
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              fontSize: 13
            }}>
              {selectedTransactions.length} transaction(s) selected
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">New Category</label>
            <select 
              className="form-select" 
              value={newCategoryId} 
              onChange={e => setNewCategoryId(e.target.value)}
              required
            >
              <option value="">Select a category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
          </div>

          {error && <div className="alert alert-error">⚠ {error}</div>}

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <>Reassigning…</> : 'Reassign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const [txns, setTxns] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editTxn, setEditTxn] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedTransactions, setSelectedTransactions] = useState(new Set());
  const [summary, setSummary] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, c, s] = await Promise.all([
        getTransactions({ limit: 500 }),
        getCategories(),
        getSummary({})
      ]);
      setTxns(t.transactions);
      setCats(Array.isArray(c) ? c : [...(c.system || []), ...(c.custom || [])]);
      setSummary(s);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = txns.filter(t => {
    if (filter === 'income' && t.type !== 'income') return false;
    if (filter === 'expense' && t.type !== 'expense') return false;
    if (search && !t.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalIncome = summary?.income || 0;
  const totalExpense = summary?.expenses || 0;

  const getCat = id => cats.find(c => c.id === id);

  const handleDelete = async id => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await deleteTransaction(id);
      load();
    } catch (e) {
      alert(e.error || 'Failed to delete transaction');
    }
  };

  const handleSelectTransaction = (id) => {
    const newSelected = new Set(selectedTransactions);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedTransactions(newSelected);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedTransactions(new Set(filtered.map(t => t.id)));
    } else {
      setSelectedTransactions(new Set());
    }
  };

  const getCategoryColor = (categoryId) => {
    const cat = getCat(categoryId);
    return cat?.color || '#9CA3AF';
  };

  return (
    <div className="fade-in">
      {showModal && (
        <TransactionModal 
          categories={cats} 
          editTxn={editTxn}
          onClose={() => { setShowModal(false); setEditTxn(null); }}
          onSave={() => { setShowModal(false); setEditTxn(null); load(); }} 
        />
      )}

      {showBulkModal && (
        <BulkReassignModal
          selectedTransactions={Array.from(selectedTransactions)}
          categories={cats}
          onClose={() => setShowBulkModal(false)}
          onSave={() => {
            setShowBulkModal(false);
            setSelectedTransactions(new Set());
            load();
          }}
        />
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Transactions</div>
          <div className="page-subtitle">{txns.length} total transactions</div>
        </div>
        <button className="btn btn-primary" id="add-transaction-btn"
          onClick={() => { setEditTxn(null); setShowModal(true); }}>
          ➕ Add Transaction
        </button>
      </div>

      {/* Summary row */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Income', value: fmt(totalIncome), color: 'var(--green)' },
          { label: 'Total Expenses', value: fmt(totalExpense), color: 'var(--red)' },
          { label: 'Net Balance', value: fmt(totalIncome - totalExpense), color: totalIncome - totalExpense >= 0 ? 'var(--green)' : 'var(--red)' }
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color, fontSize: 22 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters and Actions */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="chip-tabs">
          {['all', 'income', 'expense'].map(f => (
            <button key={f} className={`chip${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <input 
          className="form-input" 
          placeholder="🔍 Search transactions…" 
          value={search}
          onChange={e => setSearch(e.target.value)} 
          style={{ maxWidth: 260 }} 
        />
        {selectedTransactions.size > 0 && (
          <button 
            className="btn btn-secondary"
            onClick={() => setShowBulkModal(true)}
          >
            🔄 Reassign {selectedTransactions.size} items
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="loading-screen"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💸</div>
            <div className="empty-state-text">No transactions found. Add your first one!</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input 
                      type="checkbox" 
                      onChange={handleSelectAll}
                      checked={selectedTransactions.size === filtered.length && filtered.length > 0}
                    />
                  </th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => {
                  const cat = getCat(t.categoryId);
                  const isSelected = selectedTransactions.has(t.id);
                  return (
                    <tr key={t.id} style={{ background: isSelected ? 'var(--surface-hover)' : '' }}>
                      <td style={{ width: 40 }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectTransaction(t.id)}
                        />
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{t.description}</div>
                        {t.notes && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.notes}</div>}
                        {t.autoCategorized && <span className="badge badge-blue" style={{ marginTop: 3 }}>auto</span>}
                      </td>
                      <td>
                        {cat ? (
                          <span className="badge" style={{ 
                            background: `${getCategoryColor(t.categoryId)}22`, 
                            color: getCategoryColor(t.categoryId)
                          }}>
                            {cat.icon} {cat.name}
                          </span>
                        ) : <span className="badge badge-blue">{t.categoryId}</span>}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ fontWeight: 700, color: t.type === 'income' ? 'var(--green)' : 'var(--red)', fontSize: 15 }}>
                        {t.type === 'income' ? '+' : '-'}{fmt(t.amount)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => { setEditTxn({...t, date: t.date?.split('T')[0]}); setShowModal(true); }}>✏️</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
