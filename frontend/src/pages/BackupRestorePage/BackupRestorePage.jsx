import { useEffect, useState, useCallback } from 'react';
import { getBackups, createBackup, restoreBackup, deleteBackup } from '../../api/backup.js';

const fmt = n => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export default function BackupRestorePage() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const b = await getBackups();
      setBackups(b);
    } catch(e) { console.error(e); setError('Failed to load backups'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!window.confirm('Create a new backup of your financial data?')) return;
    setCreating(true);
    setError('');
    setSuccess('');
    try {
      const result = await createBackup();
      setSuccess(`✓ Backup created! Items: ${result.backup.itemCount}, Size: ${formatBytes(result.backup.size)}`);
      await load();
    } catch(err) { setError(err.error || 'Failed to create backup'); }
    finally { setCreating(false); }
  };

  const handleRestore = async (id) => {
    if (!window.confirm('Restore from this backup? This will overwrite your current data.')) return;
    setRestoring(id);
    setError('');
    setSuccess('');
    try {
      const result = await restoreBackup(id);
      setSuccess(`✓ Restore completed! Restored: ${result.details.transactionsRestored} transactions, ${result.details.accountsRestored} accounts`);
      await load();
    } catch(err) { setError(err.error || 'Failed to restore backup'); }
    finally { setRestoring(null); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this backup permanently?')) return;
    try {
      await deleteBackup(id);
      await load();
    } catch(err) { setError(err.error || 'Failed to delete backup'); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1>Backup & Restore</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Protect your financial data with automatic backups</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: 'var(--radius)', padding: 24, color: 'white' }}>
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 18 }}>Create a New Backup</h3>
          <p style={{ margin: '8px 0 0 0', opacity: 0.9, fontSize: 14 }}>Backup all your transactions, accounts, budgets, and goals</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreate} disabled={creating} style={{ background: 'white', color: '#667eea' }}>
          {creating ? <><div className="spinner" style={{width:14,height:14}}/> Creating…</> : '☁️ Create Backup Now'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📊</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Total Backups</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>{backups.length}</div>
        </div>
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>💾</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Total Size</div>
          <div style={{ fontSize: 24, fontWeight: 700 }}>
            {formatBytes(backups.reduce((sum, b) => sum + (b.size || 0), 0))}
          </div>
        </div>
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📦</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Latest Backup</div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>
            {backups.length > 0 ? new Date(backups[0].backupDate).toLocaleDateString() : 'Never'}
          </div>
        </div>
      </div>

      <div>
        <h2 style={{ marginTop: 0 }}>{backups.length === 0 ? 'No Backups' : 'Your Backups'}</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="spinner" />
          </div>
        ) : backups.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)', background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <p style={{ fontSize: 14 }}>No backups yet. Start by creating your first backup!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {backups.map(backup => (
              <div key={backup.id} style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>
                    📅 {new Date(backup.backupDate).toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 14, color: 'var(--text-muted)' }}>
                    <span>📦 {backup.itemCount} items</span>
                    <span>💾 {formatBytes(backup.size)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-sm btn-success" onClick={() => handleRestore(backup.id)} disabled={restoring === backup.id}>
                    {restoring === backup.id ? <><div className="spinner" style={{width:12,height:12}}/> Restoring…</> : '↺ Restore'}
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(backup.id)}>🗑️ Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', padding: 16, border: '1px solid var(--border)' }}>
        <h3 style={{ marginTop: 0 }}>ℹ️ About Backups</h3>
        <ul style={{ margin: '8px 0', paddingLeft: 20, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          <li>Backups include all your transactions, accounts, budgets, and goals</li>
          <li>You can keep up to 10 backups at a time</li>
          <li>Restoring a backup will overwrite your current data</li>
          <li>Backups are stored securely and encrypted</li>
          <li>You can download backups for offline storage</li>
        </ul>
      </div>
    </div>
  );
}
