import { useLocation } from 'react-router-dom';

const TITLES = {
  '/dashboard':    { title: 'Dashboard', sub: 'Your financial overview' },
  '/transactions': { title: 'Transactions', sub: 'Track every rupee' },
  '/portfolio':    { title: 'Portfolio', sub: 'Investments & holdings' },
  '/insights':     { title: 'Insights', sub: 'Smart financial analysis' },
  '/reports':      { title: 'Reports', sub: 'Download summaries & charts' },
  '/goals':        { title: 'Goals', sub: 'Budget & savings plans' },
  '/notifications':{ title: 'Alerts', sub: 'Important notifications' },
  '/profile':      { title: 'Profile', sub: 'Account settings' },
};

export default function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const info = TITLES[pathname] || { title: 'FinTrack', sub: '' };

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="hamburger-btn" onClick={onMenuClick} aria-label="Open menu">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{info.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{info.sub}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-elevated)',
          padding: '6px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </header>
  );
}
