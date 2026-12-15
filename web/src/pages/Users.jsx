import { useState } from 'react';
import { api } from '../api.js';
import { useLoad, ErrorBox, Field } from '../util.jsx';

const ROLES = [['TA', 'TA Team'], ['INTERVIEWER', 'Interviewer'], ['RECEPTIONIST', 'Receptionist']];

// MOD-01: only the TA Team creates accounts; exactly one role per user.
export default function Users() {
  const interviewers = useLoad(() => api('/users?role=INTERVIEWER&pageSize=100'), []);
  const [form, setForm] = useState({ email: '', password: '', role: '' });
  const [error, setError] = useState(null);
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const fe = error?.fieldMap?.() || {};

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(null); setOk('');
    try {
      const u = await api('/users', { method: 'POST', body: form });
      setOk(`Account created for ${u.email}. Share the initial password with them securely.`);
      setForm({ email: '', password: '', role: '' });
      interviewers.reload(true);
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="page-head"><h1>Users</h1></div>
      <div className="grid-2">
        <form className="card form" onSubmit={save}>
          <h2>Create account</h2>
          {ok ? <div className="alert success">{ok}</div> : null}
          <ErrorBox error={error && !error.fields.length ? error : null} />
          <Field label="Email" error={fe.email}><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Initial password (min 8 characters)" error={fe.password}><input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} /></Field>
          <fieldset className="field">
            <legend>Role</legend>
            {ROLES.map(([v, l]) => (
              <label key={v} className="radio"><input type="radio" name="role" value={v} checked={form.role === v} onChange={() => setForm({ ...form, role: v })} /> {l}</label>
            ))}
            {fe.role ? <small className="field-error">{fe.role}</small> : null}
          </fieldset>
          <div className="actions"><button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button></div>
        </form>
        <div className="card">
          <h2>Interviewers</h2>
          <ErrorBox error={interviewers.error} />
          <ul className="plain list">
            {(interviewers.data?.items || []).map((u) => <li key={u.userId}>{u.email}</li>)}
            {interviewers.data && !interviewers.data.items.length ? <li className="muted">No interviewers yet.</li> : null}
          </ul>
        </div>
      </div>
    </>
  );
}
