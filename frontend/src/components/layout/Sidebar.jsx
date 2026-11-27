import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';

const NAV = [
  { to: '/dashboard',    icon: '⬡', label: 'Dashboard' },
  { to: '/transactions', icon: '↕', label: 'Transactions' },
  { to: '/accounts',     icon: '🏦', label: 'Accounts' },
  { to: '/recurring',    icon: '🔄', label: 'Recurring' },
  { to: '/portfolio',    icon: '📊', label: 'Portfolio' },
  { to: '/insights',     icon: '💡', label: 'Insights' },
  { to: '/assistant',    icon: '🤖', label: 'AI Assistant' },
  { to: '/reports',      icon: '📄', label: 'Reports' },
  { to: '/goals',        icon: '🎯', label: 'Goals' },
  { to: '/notifications',icon: '🔔', label: 'Alerts' },
  { to: '/backup',       icon: '☁️', label: 'Backup' },
  { to: '/profile',      icon: '👤', label: 'Profile' },
];

export default function Sidebar({ open, onClose }) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNav = () => { if (window.innerWidth < 769) onClose?.(); };

  return (
    <>
      {/* Mobile overlay backdrop */}
      {open && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar${open ? ' sidebar-open' : ''}`}>
        {/* Brand */}
        <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #10b981, #3b82f6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 800, flexShrink: 0
            }}>₹</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>FinTrack</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Smart Finance</div>
            </div>
            {/* Mobile close button */}
            <button className="sidebar-close-btn" onClick={onClose}
              style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 20, padding: 4 }}>
              ✕
            </button>
          </div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '12px 12px' }}>
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} onClick={handleNav} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              marginBottom: 2, textDecoration: 'none', fontSize: 14, fontWeight: 500,
              transition: 'all 0.15s ease',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isActive ? 'var(--bg-elevated)' : 'transparent',
              borderLeft: isActive ? '3px solid var(--green)' : '3px solid transparent'
            })}>
              <span style={{ fontSize: 16, width: 20, textAlign: 'center' }}>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User + logout */}
        <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', marginBottom: 8 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 700, flexShrink: 0
            }}>{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'User'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email || ''}
              </div>
            </div>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost" style={{ width: '100%', fontSize: 13 }}>
            ⏻ Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
