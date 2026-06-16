import { useState } from 'react';
import { useAuthStore } from '../../store/authStore.js';
import { updateProfile } from '../../api/auth.js';

export default function ProfilePage() {
  const { user, setAuth, token } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || '', currency: user?.currency || 'INR' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const save = async e => {
    e.preventDefault(); setError(''); setSuccess(''); setLoading(true);
    try {
      const updated = await updateProfile(form);
      setAuth(token, updated);
      setSuccess('Profile updated successfully!');
    } catch(err) { setError(err.error || 'Update failed.'); }
    finally { setLoading(false); }
  };

  const initials = user?.name?.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) || 'U';

  return (
    <div className="fade-in" style={{ maxWidth: 700 }}>
      <div className="page-header">
        <div><div className="page-title">Profile</div><div className="page-subtitle">Manage your account settings</div></div>
      </div>

      {/* Avatar card */}
      <div className="card" style={{ marginBottom:24, display:'flex', alignItems:'center', gap:20 }}>
        <div style={{
          width:72, height:72, borderRadius:'50%',
          background:'linear-gradient(135deg,#3b82f6,#8b5cf6)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize:26, fontWeight:800, color:'#fff', flexShrink:0
        }}>{initials}</div>
        <div>
          <div style={{ fontSize:20, fontWeight:700 }}>{user?.name}</div>
          <div style={{ fontSize:14, color:'var(--text-secondary)', marginTop:2 }}>{user?.email}</div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>
            Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN',{month:'long',year:'numeric'}) : '—'}
          </div>
        </div>
      </div>

      {/* Edit form */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="section-title">Edit Profile</div>
        <form onSubmit={save} style={{ display:'flex', flexDirection:'column', gap:18 }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" placeholder="Your name" value={form.name}
              onChange={e => setForm({...form, name:e.target.value})} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" value={user?.email || ''} disabled style={{ opacity:0.5, cursor:'not-allowed' }} />
            <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>Email cannot be changed.</div>
          </div>
          <div className="form-group">
            <label className="form-label">Currency</label>
            <select className="form-select" value={form.currency} onChange={e => setForm({...form, currency:e.target.value})}>
              <option value="INR">₹ INR – Indian Rupee</option>
              <option value="USD">$ USD – US Dollar</option>
              <option value="EUR">€ EUR – Euro</option>
              <option value="GBP">£ GBP – British Pound</option>
            </select>
          </div>
          {success && <div className="alert alert-success">✓ {success}</div>}
          {error   && <div className="alert alert-error">⚠ {error}</div>}
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ alignSelf:'flex-start' }}>
            {loading ? <><div className="spinner" style={{width:14,height:14}}/> Saving…</> : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Account info */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="section-title">Account Information</div>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[
            { label:'User ID', value: user?.id ? user.id.slice(0,16)+'…' : '—' },
            { label:'Account Status', value:'Active', badge:'badge-green' },
            { label:'Authentication', value:'JWT Secured', badge:'badge-blue' },
            { label:'Data Isolation', value:'Strict (per-user)', badge:'badge-green' }
          ].map(r => (
            <div key={r.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:'1px solid var(--border)' }}>
              <span style={{ fontSize:14, color:'var(--text-secondary)' }}>{r.label}</span>
              {r.badge ? <span className={`badge ${r.badge}`}>{r.value}</span>
                       : <span style={{ fontSize:14, fontFamily:'monospace', color:'var(--text-muted)' }}>{r.value}</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Broker connections */}
      <div className="card">
        <div className="section-title">🔗 Broker Connections</div>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {[
            { name:'Zerodha Kite', status:'Mock Mode', icon:'🟢', desc:'Auto-connected via mock broker' },
            { name:'Upstox',       status:'Mock Mode', icon:'🟢', desc:'Auto-connected via mock broker' }
          ].map(b => (
            <div key={b.name} style={{ display:'flex', alignItems:'center', gap:14, padding:'14px 16px', background:'var(--bg-elevated)', borderRadius:'var(--radius-sm)', border:'1px solid var(--border)' }}>
              <div style={{ fontSize:24 }}>{b.icon}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:600 }}>{b.name}</div>
                <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>{b.desc}</div>
              </div>
              <span className="badge badge-green">{b.status}</span>
            </div>
          ))}
          <div style={{ fontSize:12, color:'var(--text-muted)', padding:'8px 4px' }}>
            💡 Set <code>BROKER_MODE=live</code> in <code>.env</code> and add your API keys to connect real accounts.
          </div>
        </div>
      </div>
    </div>
  );
}
