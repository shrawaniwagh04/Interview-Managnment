import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, ROLE_HOME } from '../auth.js';

// MOD-01: email + password only — no SSO, no sign-up (AC-001.4, AC-003.2).
export default function Login() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { user } = await api('/auth/login', { method: 'POST', body: { email, password } });
      const me = { userId: user.userId, email: user.email, role: user.role };
      setUser(me);
      navigate(ROLE_HOME[me.role], { replace: true });
    } catch (err) {
      setError(err.code === 'ERR-02' ? 'Enter a valid email and your password.' : err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="login-wrap">
      <form className="card login" onSubmit={submit}>
        <h1>Interview Tracking</h1>
        <p className="muted">Sign in with your work email.</p>
        {error ? <div className="alert error" role="alert">{error}</div> : null}
        <label className="field"><span>Email</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="field"><span>Password</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted small">Accounts are created by the TA Team.</p>
      </form>
    </div>
  );
}
