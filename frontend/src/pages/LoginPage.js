import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login, seedData } from '../api';

const credentials = [
  { role: 'Admin',      email: 'admin@oneforall.com',       pw: 'admin123' },
  { role: 'Manager',    email: 'manager@oneforall.com',     pw: 'manager123' },
  { role: 'Nurse',      email: 'nurse@oneforall.com',       pw: 'nurse123' },
  { role: 'Carer',      email: 'worker@oneforall.com',      pw: 'worker123' },
  { role: 'Kitchen',    email: 'kitchen@oneforall.com',     pw: 'kitchen123' },
  { role: 'Housekeep.', email: 'housekeeper@oneforall.com', pw: 'housekeeper123' },
];

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await login(form);
      const { token, ...userData } = res.data;
      loginUser(userData, token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally { setLoading(false); }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedData();
      setForm({ email: 'admin@oneforall.com', password: 'admin123' });
    } catch (err) {
      alert('Seed failed: ' + (err.response?.data?.message || err.message));
    } finally { setSeeding(false); }
  };

  const quickLogin = (email, pw) => setForm({ email, password: pw });

  return (
    <div className="login-page">
      {/* Left panel */}
      <div className="login-left">
        <div className="login-brand">
          <span className="pip" />
          <span className="login-brand-name">One For All</span>
        </div>

        <h1 className="login-headline">
          Care management<br />
          <em>that works for</em><br />
          everyone.
        </h1>

        <p className="login-subline">
          A complete digital care home management system — real-time records, medication tracking, compliance monitoring, and more.
        </p>

        <div className="login-stats">
          <div>
            <div className="login-stat-val">8</div>
            <div className="login-stat-lbl">Residents</div>
          </div>
          <div>
            <div className="login-stat-val">6</div>
            <div className="login-stat-lbl">Staff Roles</div>
          </div>
          <div>
            <div className="login-stat-val">24/7</div>
            <div className="login-stat-lbl">Monitoring</div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="login-right">
        <h2 className="login-card-title">Sign in</h2>
        <p className="login-card-sub">Enter your credentials to access the system</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              className="form-control"
              type="email" name="email"
              placeholder="your@email.com"
              value={form.email}
              onChange={handleChange}
              required autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-control"
              type="password" name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          {error && (
            <div style={{ background: 'var(--rose-bg)', border: '1px solid var(--rose-light)', borderLeft: '3px solid var(--rose)', borderRadius: '0 var(--radius-inner) var(--radius-inner) 0', padding: '10px 14px', fontSize: 13, color: 'var(--rose)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="ti ti-alert-circle" />
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '11px', fontSize: 14 }}
            disabled={loading}
          >
            {loading
              ? <><i className="ti ti-loader" style={{ animation: 'spin 0.65s linear infinite' }} /> Signing in...</>
              : <><i className="ti ti-login" /> Sign In</>
            }
          </button>
        </form>

        {/* Demo credentials */}
        <div className="login-creds">
          <div className="login-creds-title">Demo Credentials — click to fill</div>
          {credentials.map(c => (
            <div
              key={c.role}
              className="login-creds-row"
              onClick={() => quickLogin(c.email, c.pw)}
              style={{ cursor: 'pointer', borderRadius: 5, padding: '2px 4px', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--teal-bg)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <span className="login-creds-role">{c.role}</span>
              <span className="login-creds-value">{c.email}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
          <button
            className="btn btn-ghost"
            onClick={handleSeed}
            disabled={seeding}
            style={{ width: '100%', justifyContent: 'center', fontSize: 12.5 }}
          >
            <i className="ti ti-database-import" />
            {seeding ? 'Loading demo data...' : 'Load Demo Data (first time only)'}
          </button>
        </div>
      </div>
    </div>
  );
}