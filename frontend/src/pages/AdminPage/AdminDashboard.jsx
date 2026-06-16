import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '../../store/adminStore.js';
import { adminAPI } from '../../api/admin.js';
import './AdminDashboard.css';

const fmt = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const fmtDate = ts => ts ? new Date(ts).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' }) : '—';
const timeAgo = ts => {
  if (!ts) return '—';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="admin-stat-card" style={{ '--ac': color }}>
      <div className="admin-stat-icon">{icon}</div>
      <div className="admin-stat-label">{label}</div>
      <div className="admin-stat-value">{value}</div>
      {sub && <div className="admin-stat-sub">{sub}</div>}
    </div>
  );
}

function UserDetailModal({ userId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getUserById(userId).then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, [userId]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">👤 User Details</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {loading && <div className="loading-screen"><div className="spinner spinner-lg"/></div>}

        {data && !loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Profile */}
            <div style={{ display:'flex', alignItems:'center', gap:16, background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', padding:16 }}>
              <div style={{ width:52, height:52, borderRadius:'50%', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, flexShrink:0 }}>
                {data.name?.[0]?.toUpperCase()}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:17 }}>{data.name}</div>
                <div style={{ color:'var(--text-muted)', fontSize:13 }}>{data.email}</div>
                <div style={{ marginTop:6 }}>
                  <span className={`badge ${data.isActive !== false ? 'badge-green' : 'badge-red'}`}>
                    {data.isActive !== false ? '● Active' : '● Inactive'}
                  </span>
                </div>
              </div>
              <div style={{ textAlign:'right', fontSize:12, color:'var(--text-muted)' }}>
                <div>Joined</div>
                <div style={{ color:'var(--text-secondary)', marginTop:2 }}>{fmtDate(data.createdAt)}</div>
              </div>
            </div>

            {/* Stats grid */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { label:'Total Logins',   value: data.totalLogins || 0 },
                { label:'Failed Logins', value: data.failedLogins || 0 },
                { label:'Transactions',  value: data.stats?.txnCount || 0 },
              ].map(s => (
                <div key={s.label} style={{ background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', padding:'12px 14px', textAlign:'center' }}>
                  <div style={{ fontSize:22, fontWeight:800 }}>{s.value}</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { label:'Total Income',  value: fmt(data.stats?.totalIncome),   color:'var(--green)' },
                { label:'Total Expense', value: fmt(data.stats?.totalExpense),  color:'var(--red)' },
                { label:'Net Savings',   value: fmt(data.stats?.netSavings),    color: data.stats?.netSavings >= 0 ? 'var(--green)' : 'var(--red)' },
              ].map(s => (
                <div key={s.label} style={{ background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', padding:'12px 14px', textAlign:'center' }}>
                  <div style={{ fontSize:18, fontWeight:800, color:s.color }}>{s.value}</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Login history */}
            <div>
              <div className="section-title" style={{ marginBottom:10 }}>🕐 Recent Login Activity</div>
              {data.loginHistory?.length > 0 ? (
                <div style={{ maxHeight:220, overflowY:'auto' }}>
                  <table className="data-table">
                    <thead><tr><th>Time</th><th>Status</th><th>IP</th></tr></thead>
                    <tbody>
                      {data.loginHistory.slice(0, 15).map(h => (
                        <tr key={h.id}>
                          <td style={{ fontSize:12 }}>{fmtDate(h.timestamp)}</td>
                          <td><span className={`badge ${h.success ? 'badge-green' : 'badge-red'}`}>{h.success ? 'Success' : 'Failed'}</span></td>
                          <td style={{ color:'var(--text-muted)', fontSize:12 }}>{h.ip}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <div style={{ color:'var(--text-muted)', fontSize:13, padding:8 }}>No login history.</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { logout, token } = useAdminStore();
  const navigate = useNavigate();

  const [tab,         setTab]         = useState('overview');
  const [stats,       setStats]       = useState(null);
  const [users,       setUsers]       = useState([]);
  const [history,     setHistory]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [actionMsg,   setActionMsg]   = useState('');
  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('all');
  const [detailId,    setDetailId]    = useState(null);
  const [confirmDel,  setConfirmDel]  = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, u, h] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(),
        adminAPI.getHistory()
      ]);
      setStats(s);
      setUsers(u);
      setHistory(h);
    } catch (err) {
      if (err.error?.includes('Admin')) { logout(); navigate('/admin/login'); }
    } finally { setLoading(false); }
  }, [logout, navigate]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  const handleToggle = async (id, isActive) => {
    try {
      const res = await adminAPI.toggleUser(id);
      setActionMsg(res.message);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, isActive: !isActive } : u));
      setTimeout(() => setActionMsg(''), 3000);
    } catch (err) { setActionMsg(err.error || 'Action failed'); }
  };

  const handleDelete = async id => {
    try {
      const res = await adminAPI.deleteUser(id);
      setActionMsg(res.message);
      setUsers(prev => prev.filter(u => u.id !== id));
      setConfirmDel(null);
      setTimeout(() => setActionMsg(''), 3000);
    } catch (err) { setActionMsg(err.error || 'Delete failed'); }
  };

  const filteredUsers = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
                        u.email.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' ? true :
                        filter === 'active' ? u.isActive !== false :
                        filter === 'inactive' ? u.isActive === false : true;
    return matchSearch && matchFilter;
  });

  return (
    <div className="admin-shell">
      {/* ── Sidebar ── */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="admin-shield">🛡️</div>
          <div>
            <div style={{ fontWeight:800, fontSize:15 }}>FinTrack</div>
            <div style={{ fontSize:11, color:'var(--text-muted)' }}>Admin Portal</div>
          </div>
        </div>

        <nav className="admin-nav">
          {[
            { id:'overview',  icon:'📊', label:'Overview' },
            { id:'users',     icon:'👥', label:'Users' },
            { id:'logins',    icon:'🔐', label:'Login History' },
          ].map(item => (
            <button
              key={item.id}
              className={`admin-nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button className="admin-logout-btn" onClick={handleLogout}>
          ⏻ Sign Out
        </button>
      </aside>

      {/* ── Main content ── */}
      <main className="admin-main">
        {/* Topbar */}
        <div className="admin-topbar">
          <div>
            <h1 className="admin-topbar-title">
              {tab === 'overview' ? '📊 Platform Overview' : tab === 'users' ? '👥 User Management' : '🔐 Login History'}
            </h1>
            <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>FinTrack Admin Panel</div>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <button className="btn btn-secondary btn-sm" onClick={loadData}>↻ Refresh</button>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#8b5cf6,#6366f1)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:800 }}>A</div>
          </div>
        </div>

        <div className="admin-content">
          {/* Action message */}
          {actionMsg && (
            <div className="alert alert-success" style={{ marginBottom:20, fontSize:13 }}>
              ✓ {actionMsg}
            </div>
          )}

          {loading && (
            <div className="loading-screen">
              <div className="spinner spinner-lg"/>
              <span>Loading admin data…</span>
            </div>
          )}

          {/* ── OVERVIEW TAB ── */}
          {!loading && tab === 'overview' && stats && (
            <div className="fade-in">
              {/* Stat cards */}
              <div className="admin-stats-grid">
                <StatCard icon="👥" label="Total Users"   value={stats.totalUsers}   sub={`${stats.activeUsers} active`}         color="#3b82f6"/>
                <StatCard icon="✅" label="Active Users"  value={stats.activeUsers}  sub="can log in"                             color="#10b981"/>
                <StatCard icon="🚫" label="Inactive"      value={stats.inactiveUsers} sub="deactivated"                           color="#ef4444"/>
                <StatCard icon="🌐" label="Active Today"  value={stats.activeToday}  sub="logged in last 24h"                    color="#f59e0b"/>
                <StatCard icon="💳" label="Transactions"  value={stats.totalTransactions} sub="across all users"                  color="#8b5cf6"/>
                <StatCard icon="📈" label="Total Income"  value={fmt(stats.totalIncome)}  sub="platform-wide"                    color="#10b981"/>
                <StatCard icon="📉" label="Total Expense" value={fmt(stats.totalExpense)} sub="platform-wide"                    color="#ef4444"/>
                <StatCard icon="💰" label="Net Flow"      value={fmt(stats.netFlow)}      sub={stats.netFlow >= 0 ? 'positive' : 'negative'} color={stats.netFlow >= 0 ? '#10b981' : '#ef4444'}/>
              </div>

              {/* Logins this week */}
              <div className="card" style={{ marginTop:28 }}>
                <div className="section-title">📅 Login Activity — Last 7 Days</div>
                <div className="admin-bar-chart">
                  {(stats.loginsPerDay || []).map(d => {
                    const maxCount = Math.max(...(stats.loginsPerDay || []).map(x => x.count), 1);
                    const pct = (d.count / maxCount) * 100;
                    return (
                      <div key={d.date} className="admin-bar-col">
                        <div className="admin-bar-count">{d.count}</div>
                        <div className="admin-bar-wrap">
                          <div className="admin-bar-fill" style={{ height:`${Math.max(pct, 4)}%` }}/>
                        </div>
                        <div className="admin-bar-label">{new Date(d.date).toLocaleDateString('en-IN', { weekday:'short' })}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent logins */}
              <div className="card" style={{ marginTop:20 }}>
                <div className="section-title">🕐 Recent Login Events</div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>User</th><th>Time</th><th>Status</th><th>IP</th></tr></thead>
                    <tbody>
                      {(stats.recentLogins || []).slice(0, 8).map(h => {
                        const u = users.find(u => u.id === h.userId);
                        return (
                          <tr key={h.id}>
                            <td>
                              <div style={{ fontWeight:600 }}>{u?.name || h.email}</div>
                              <div style={{ fontSize:12, color:'var(--text-muted)' }}>{h.email}</div>
                            </td>
                            <td style={{ color:'var(--text-muted)', fontSize:12 }}>{fmtDate(h.timestamp)}</td>
                            <td><span className={`badge ${h.success ? 'badge-green' : 'badge-red'}`}>{h.success ? 'Success' : 'Failed'}</span></td>
                            <td style={{ color:'var(--text-muted)', fontSize:12 }}>{h.ip}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── USERS TAB ── */}
          {!loading && tab === 'users' && (
            <div className="fade-in">
              {/* Search + filter */}
              <div className="admin-user-toolbar">
                <input
                  className="form-input"
                  style={{ maxWidth:320 }}
                  placeholder="Search by name or email…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                <div className="chip-tabs">
                  {['all','active','inactive'].map(f => (
                    <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                      {f === 'all' ? ` (${users.length})` : f === 'active' ? ` (${users.filter(u=>u.isActive!==false).length})` : ` (${users.filter(u=>u.isActive===false).length})`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding:0, overflow:'hidden' }}>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Status</th>
                        <th>Last Login</th>
                        <th>Logins</th>
                        <th>Transactions</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 && (
                        <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--text-muted)', padding:32 }}>No users found</td></tr>
                      )}
                      {filteredUsers.map(u => (
                        <tr key={u.id}>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                              <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#3b82f6,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, flexShrink:0 }}>
                                {u.name?.[0]?.toUpperCase()}
                              </div>
                              <div>
                                <div style={{ fontWeight:600, fontSize:14 }}>{u.name}</div>
                                <div style={{ fontSize:12, color:'var(--text-muted)' }}>{u.email}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${u.isActive !== false ? 'badge-green' : 'badge-red'}`}>
                              {u.isActive !== false ? '● Active' : '● Inactive'}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontSize:13 }}>{u.lastLogin ? timeAgo(u.lastLogin) : '—'}</div>
                            {u.lastLoginIp && <div style={{ fontSize:11, color:'var(--text-muted)' }}>{u.lastLoginIp}</div>}
                          </td>
                          <td>
                            <div style={{ display:'flex', gap:6, alignItems:'center' }}>
                              <span style={{ color:'var(--green)', fontWeight:600 }}>{u.totalLogins || 0}</span>
                              {u.failedLogins > 0 && <span style={{ color:'var(--red)', fontSize:11 }}>({u.failedLogins} failed)</span>}
                            </div>
                          </td>
                          <td style={{ fontWeight:600 }}>{u.txnCount || 0}</td>
                          <td style={{ fontSize:12, color:'var(--text-muted)' }}>{fmtDate(u.createdAt)}</td>
                          <td>
                            <div style={{ display:'flex', gap:6 }}>
                              <button
                                className="btn btn-sm btn-secondary"
                                title="View details"
                                onClick={() => setDetailId(u.id)}
                              >👁</button>
                              <button
                                className={`btn btn-sm ${u.isActive !== false ? 'btn-danger' : 'btn-primary'}`}
                                title={u.isActive !== false ? 'Deactivate' : 'Activate'}
                                onClick={() => handleToggle(u.id, u.isActive !== false)}
                              >
                                {u.isActive !== false ? '🚫' : '✅'}
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                title="Delete user"
                                onClick={() => setConfirmDel(u)}
                              >🗑</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── LOGIN HISTORY TAB ── */}
          {!loading && tab === 'logins' && (
            <div className="fade-in">
              <div className="card" style={{ padding:0, overflow:'hidden' }}>
                <div style={{ padding:'20px 20px 0' }}>
                  <div className="section-title">🔐 All Login Events (latest 200)</div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>User</th><th>Email</th><th>Time</th><th>Status</th><th>IP Address</th></tr></thead>
                    <tbody>
                      {history.length === 0 && (
                        <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--text-muted)', padding:32 }}>No login events recorded yet.</td></tr>
                      )}
                      {history.map(h => {
                        const u = users.find(u => u.id === h.userId);
                        return (
                          <tr key={h.id}>
                            <td style={{ fontWeight:600 }}>{u?.name || '—'}</td>
                            <td style={{ fontSize:13, color:'var(--text-muted)' }}>{h.email}</td>
                            <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{fmtDate(h.timestamp)}</td>
                            <td><span className={`badge ${h.success ? 'badge-green' : 'badge-red'}`}>{h.success ? '✓ Success' : '✗ Failed'}</span></td>
                            <td style={{ fontSize:12, color:'var(--text-muted)', fontFamily:'monospace' }}>{h.ip}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── User Detail Modal ── */}
      {detailId && <UserDetailModal userId={detailId} onClose={() => setDetailId(null)} />}

      {/* ── Delete Confirm Modal ── */}
      {confirmDel && (
        <div className="modal-overlay" onClick={() => setConfirmDel(null)}>
          <div className="modal" style={{ maxWidth:420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">⚠ Delete User</span>
              <button className="modal-close" onClick={() => setConfirmDel(null)}>✕</button>
            </div>
            <p style={{ color:'var(--text-secondary)', lineHeight:1.6, fontSize:14 }}>
              Are you sure you want to permanently delete <strong style={{ color:'var(--text-primary)' }}>{confirmDel.name}</strong> ({confirmDel.email})?
              <br/><br/>
              <span style={{ color:'var(--red)' }}>This will delete all their transactions, goals, portfolio data, and login history. This action cannot be undone.</span>
            </p>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setConfirmDel(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => handleDelete(confirmDel.id)}>
                🗑 Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
