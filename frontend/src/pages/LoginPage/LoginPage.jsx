import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register } from '../../api/auth.js';
import { useAuthStore } from '../../store/authStore.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore(s => s.setAuth);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const fn = mode === 'login' ? login : register;
      const data = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password };
      const res = await fn(data);
      setAuth(res.token, res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, position: 'relative', overflow: 'hidden'
    }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute', width: 600, height: 600,
        background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)',
        top: '10%', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute', width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)',
        bottom: '10%', right: '15%', pointerEvents: 'none'
      }} />

      <div className="slide-up" style={{ width: '100%', maxWidth: 420, position: 'relative' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: 'linear-gradient(135deg, #10b981, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, fontWeight: 800, margin: '0 auto 14px'
          }}>₹</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 4 }}>FinTrack</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Smart Personal Finance Platform</p>
        </div>

        <div className="card" style={{ padding: '32px' }}>
          {/* Mode tabs */}
          <div style={{ display: 'flex', marginBottom: 28, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: 4 }}>
            {['login','register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex: 1, padding: '8px', borderRadius: 'calc(var(--radius-sm) - 2px)',
                  border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
                  fontFamily: 'var(--font)', transition: 'all 0.2s',
                  background: mode === m ? 'var(--bg-surface)' : 'transparent',
                  color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                  boxShadow: mode === m ? 'var(--shadow)' : 'none'
                }}>
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input id="reg-name" className="form-input" type="text" placeholder="John Doe"
                  value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input id="auth-email" className="form-input" type="email" placeholder="you@example.com"
                value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input id="auth-password" className="form-input" type="password" placeholder="••••••••"
                value={form.password} onChange={e => setForm({...form, password: e.target.value})} required minLength={6} />
            </div>

            {error && (
              <div className="alert alert-error" id="auth-error">
                <span>⚠</span> {error}
              </div>
            )}

            <button id="auth-submit" type="submit" className="btn btn-primary btn-lg" disabled={loading}
              style={{ marginTop: 4 }}>
              {loading ? <><div className="spinner" style={{width:16,height:16}}/> Processing…</> :
                mode === 'login' ? 'Sign In →' : 'Create Account →'}
            </button>
          </form>

          {mode === 'login' && (
            <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-muted)' }}>
              Demo: Register a new account to get started
            </p>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'var(--text-muted)' }}>
          Secured with JWT • Data isolated per user
        </p>
      </div>
    </div>
  );
}
