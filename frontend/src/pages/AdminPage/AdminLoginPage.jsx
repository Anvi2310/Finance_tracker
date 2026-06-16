import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '../../store/adminStore.js';
import './AdminLoginPage.css';

export default function AdminLoginPage() {
  const [email, setEmail]       = useState('admin@fintrack.com');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const { login, loading }      = useAdminStore();
  const navigate                = useNavigate();

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    const res = await login(email, password);
    if (res.ok) navigate('/admin', { replace: true });
    else setError(res.error);
  };

  return (
    <div className="admin-login-root">
      {/* Background grid */}
      <div className="admin-login-bg" />

      <div className="admin-login-card">
        {/* Shield icon */}
        <div className="admin-login-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>

        <h1 className="admin-login-title">Admin Portal</h1>
        <p className="admin-login-sub">Restricted access — administrators only</p>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@fintrack.com"
              autoComplete="username"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              id="admin-password"
              type="password"
              className="form-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="alert alert-error" style={{ fontSize: 13 }}>
              <span>⚠</span> {error}
            </div>
          )}

          <button
            id="admin-login-btn"
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: 4 }}
            disabled={loading}
          >
            {loading ? <span className="spinner" /> : '🔐 Sign In as Admin'}
          </button>
        </form>

        <p className="admin-login-footer">
          <a href="/login" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: 13 }}>
            ← Back to user login
          </a>
        </p>
      </div>
    </div>
  );
}
