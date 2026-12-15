import { useState } from 'react';
import { api, qs } from '../api.js';
import { useLoad, ErrorBox, Field, Pager, Modal, StatusBadge, fmtDate, fmtDateTime } from '../util.jsx';
import { ScheduleDialog } from './Interviews.jsx';

function CreateCandidate({ onClose, onDone, onOpenExisting }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', position: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const fe = error?.fieldMap?.() || {};
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.set(k, v));
    if (file) fd.set('resume', file);
    try { onDone(await api('/candidates', { method: 'POST', form: fd })); }
    catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <Modal title="Add candidate" onClose={onClose}>
      <form className="form" onSubmit={save}>
        {error?.code === 'ERR-05' ? (
          <div className="alert warn">
            A candidate with this email or phone already exists. Use the existing record:
            <ul className="plain">
              {(error.details.existing || []).map((c) => (
                <li key={c.candidateId}><button type="button" className="link" onClick={() => onOpenExisting(c.candidateId)}>{c.name}</button></li>
              ))}
            </ul>
          </div>
        ) : <ErrorBox error={error && !error.fields.length ? error : null} />}
        <Field label="Full name" error={fe.name}><input value={form.name} onChange={set('name')} required maxLength={200} /></Field>
        <div className="row">
          <Field label="Email" error={fe.email}><input type="email" value={form.email} onChange={set('email')} required /></Field>
          <Field label="Phone" error={fe.phone}><input type="tel" value={form.phone} onChange={set('phone')} required placeholder="+91 98000 00000" /></Field>
        </div>
        <Field label="Position applied for" error={fe.position}><input value={form.position} onChange={set('position')} required maxLength={200} /></Field>
        <Field label="Resume (PDF or Word)" error={fe.resume}>
          <input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setFile(e.target.files[0] || null)} />
        </Field>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Add candidate'}</button>
        </div>
      </form>
    </Modal>
  );
}

function CandidateDetail({ candidateId, onClose }) {
  const d = useLoad(() => api(`/candidates/${candidateId}`), [candidateId]);
  const [scheduling, setScheduling] = useState(false);
  const [linkErr, setLinkErr] = useState(null);
  const c = d.data;

  const openResume = async () => {
    setLinkErr(null);
    try { const r = await api(`/candidates/${candidateId}/resume`); window.open(r.url, '_blank', 'noopener'); }
    catch (e) { setLinkErr(e); }
  };

  return (
    <Modal title="Candidate" onClose={onClose}>
      <ErrorBox error={d.error || linkErr} />
      {c ? (
        <>
          <dl className="details">
            <dt>Name</dt><dd>{c.name}</dd>
            <dt>Email</dt><dd>{c.email}</dd>
            <dt>Phone</dt><dd>{c.phone}</dd>
            <dt>Position</dt><dd>{c.position}</dd>
            <dt>Resume</dt><dd>{c.resume ? <button className="link" onClick={openResume}>{c.resume.fileName || 'Download'}</button> : <span className="muted">Not uploaded</span>}</dd>
            <dt>Added</dt><dd>{fmtDateTime(c.createdAt)}</dd>
          </dl>
          <div className="page-head small">
            <h3>Interview rounds</h3>
            <button className="btn primary small" onClick={() => setScheduling(true)}>+ Schedule round</button>
          </div>
          <table className="table compact">
            <thead><tr><th>Date</th><th>Time</th><th>Interviewer</th><th>Status</th></tr></thead>
            <tbody>
              {c.interviews.map((i) => (
                <tr key={i.interviewId}><td>{fmtDate(i.scheduledDate)}</td><td>{i.scheduledStartTime}</td><td>{i.interviewer.email}</td><td><StatusBadge status={i.status} autoClosed={i.autoClosedFlag} /></td></tr>
              ))}
              {!c.interviews.length ? <tr><td colSpan="4" className="empty">No interviews yet.</td></tr> : null}
            </tbody>
          </table>
        </>
      ) : null}
      {scheduling && c ? <ScheduleDialog candidate={c} onClose={() => setScheduling(false)} onDone={() => { setScheduling(false); d.reload(true); }} /> : null}
    </Modal>
  );
}

export default function Candidates() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);
  const q = query.trim().length >= 2 ? query.trim() : '';
  const list = useLoad(() => api(`/candidates${qs({ query: q, page, pageSize: 25 })}`), [q, page]);

  return (
    <>
      <div className="page-head">
        <h1>Candidates</h1>
        <button className="btn primary" onClick={() => setCreating(true)}>+ Add candidate</button>
      </div>
      <div className="card filters">
        <Field label="Search"><input placeholder="Name, email or phone (min 2 characters)" value={query} onChange={(e) => { setPage(1); setQuery(e.target.value); }} /></Field>
      </div>
      <ErrorBox error={list.error} />
      <div className="card">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Position</th><th /></tr></thead>
          <tbody>
            {(list.data?.items || []).map((c) => (
              <tr key={c.candidateId}>
                <td>{c.name}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.position}</td>
                <td className="row-actions"><button className="btn ghost small" onClick={() => setOpenId(c.candidateId)}>Open</button></td>
              </tr>
            ))}
            {list.data && !list.data.items.length ? <tr><td colSpan="5" className="empty">No candidates found.</td></tr> : null}
          </tbody>
        </table>
        {list.data ? <Pager page={page} pageSize={25} total={list.data.total} onPage={setPage} /> : null}
      </div>
      {creating ? (
        <CreateCandidate
          onClose={() => setCreating(false)}
          onDone={(c) => { setCreating(false); list.reload(true); setOpenId(c.candidateId); }}
          onOpenExisting={(id) => { setCreating(false); setOpenId(id); }}
        />
      ) : null}
      {openId ? <CandidateDetail candidateId={openId} onClose={() => { setOpenId(null); list.reload(true); }} /> : null}
    </>
  );
}
