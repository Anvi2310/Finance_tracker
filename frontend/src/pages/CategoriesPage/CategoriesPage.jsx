import { useEffect, useState, useCallback } from 'react';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../../api/categories.js';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const ICONS = ['📦', '🎓', '💼', '🏥', '🍴', '🎮', '📚', '🛫', '🏠', '💻', '👕', '🚗'];
const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#06B6D4', '#F97316', '#6366F1', '#84CC16', '#D946EF'];

function Modal({ onClose, onSave, editCategory, allCategories }) {
  const [form, setForm] = useState(editCategory || { name: '', icon: '📦', color: '#3B82F6', type: 'expense' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async e => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (editCategory) {
        await updateCategory(editCategory.id, form);
      } else {
        await createCategory(form);
      }
      onSave();
    } catch (err) {
      setError(err.response?.data?.error || err.error || 'Failed to save');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal slide-up">
        <div className="modal-header">
          <div className="modal-title">{editCategory ? 'Edit Category' : 'Create Custom Category'}</div>
          <button className="modal-close btn btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Category Name</label>
            <input
              className="form-input"
              placeholder="e.g. Groceries, Gas, Entertainment"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Type</label>
              <select
                className="form-select"
                value={form.type}
                onChange={e => setForm({ ...form, type: e.target.value })}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Icon</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {ICONS.map(icon => (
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
              {COLORS.map(color => (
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
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <>Saving…</> : 'Save Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategoriesState] = useState({ system: [], custom: [] });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await getCategories();
      // Handle both flat and grouped responses
      if (Array.isArray(resp)) {
        const system = resp.filter(c => c.isSystem);
        const custom = resp.filter(c => !c.isSystem);
        setCategoriesState({ system, custom });
      } else {
        setCategoriesState(resp);
      }
    } catch (e) {
      console.error(e);
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async id => {
    if (!window.confirm('Delete this custom category?')) return;
    try {
      await deleteCategory(id);
      await load();
    } catch (err) {
      alert(err.response?.data?.error || err.error || 'Failed to delete');
    }
  };

  const handleEdit = cat => {
    setEditCategory(cat);
    setShowModal(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Categories</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Manage system and custom transaction categories</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditCategory(null);
            setShowModal(true);
          }}
        >
          ➕ New Category
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* System Categories */}
          <div>
            <h2 style={{ marginTop: 0, marginBottom: 16, fontSize: 16, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              System Categories
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {categories.system.map(cat => (
                <div
                  key={cat.id}
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: 16,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ fontSize: 24 }}>{cat.icon}</div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{cat.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>System</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Categories */}
          <div>
            <h2 style={{ marginTop: 0, marginBottom: 16, fontSize: 16, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Custom Categories {categories.custom.length > 0 && `(${categories.custom.length})`}
            </h2>
            {categories.custom.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: 40,
                  background: 'var(--surface)',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)'
                }}
              >
                <p>No custom categories yet. Create one to get started!</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
                {categories.custom.map(cat => (
                  <div
                    key={cat.id}
                    style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius)',
                      padding: 16,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ fontSize: 24 }}>{cat.icon}</div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{cat.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {cat.type === 'expense' ? 'Expense' : cat.type === 'income' ? 'Income' : 'Both'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-icon btn-sm" onClick={() => handleEdit(cat)}>
                        ✏️
                      </button>
                      <button className="btn btn-icon btn-sm" onClick={() => handleDelete(cat.id)}>
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {showModal && (
        <Modal
          onClose={() => {
            setShowModal(false);
            setEditCategory(null);
          }}
          onSave={() => {
            setShowModal(false);
            setEditCategory(null);
            load();
          }}
          editCategory={editCategory}
          allCategories={categories}
        />
      )}
    </div>
  );
}
