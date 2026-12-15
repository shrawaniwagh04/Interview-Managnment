import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, qs } from '../api.js';
import { useLoad, StatusBadge, ErrorBox, Field, Pager, Modal, fmtDate, fmtTime, today, shiftDate, STATUS_LABEL } from '../util.jsx';

const DURATIONS = [30, 45, 60];

/** Interviewer list for pickers (AUTH-API-04). */
export function useInterviewers() {
  return useLoad(() => api('/users?role=INTERVIEWER&pageSize=100').then((r) => r.items), []);
}

/**
 * Submits a scheduling request; on ERR-07 asks the TA to confirm the double booking
 * and re-sends with acknowledgeConflict (FR-011, BR-6).
 */
function useConflictSubmit() {
  const [conflict, setConflict] = useState(null);
  const submit = async (send) => {
    try { return await send(false); }
    catch (e) {
      if (e.code === 'ERR-07') {
        return new Promise((resolve, reject) => setConflict({
          conflicts: e.details.conflicts || [],
          confirm: async () => { setConflict(null); try { resolve(await send(true)); } catch (x) { reject(x); } },
          cancel: () => { setConflict(null); resolve(null); },
        }));
      }
      throw e;
    }
  };
  const dialog = conflict ? (
    <Modal title="Interviewer already booked" onClose={conflict.cancel}>
      <div className="alert warn">The interviewer already has an interview at this time. You can still save.</div>
      <ul className="plain">
        {conflict.conflicts.map((c) => (
          <li key={c.interviewId}>{fmtDate(c.scheduledDate)} at {c.scheduledStartTime} ({c.plannedDurationMin} min)</li>
        ))}
      </ul>
      <div className="actions">
        <button className="btn ghost" onClick={conflict.cancel}>Go back</button>
        <button className="btn primary" onClick={conflict.confirm}>Save anyway</button>
      </div>
    </Modal>
  ) : null;
  return { submit, dialog };
}

export function ScheduleDialog({ candidate, onClose, onDone }) {
  const interviewers = useInterviewers();
  const [cand, setCand] = useState(candidate || null);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [form, setForm] = useState({ interviewerId: '', scheduledDate: today(), scheduledStartTime: '10:00', plannedDurationMin: 45 });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { submit, dialog } = useConflictSubmit();

  useEffect(() => {
    if (candidate || search.trim().length < 2) { setResults([]); return undefined; }
    const t = setTimeout(() => api(`/candidates${qs({ query: search.trim(), pageSize: 8 })}`).then((r) => setResults(r.items)).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [search, candidate]);

  const fe = error?.fieldMap?.() || {};
  const set = (k) => (e) => setForm({ ...form, [k]: k === 'plannedDurationMin' ? Number(e.target.value) : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await submit((ack) => api('/interviews', { method: 'POST', body: { candidateId: cand?.candidateId, ...form, acknowledgeConflict: ack } }));
      if (r) onDone(r);
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <Modal title="Schedule interview" onClose={onClose}>
      <form onSubmit={save} className="form">
        <ErrorBox error={error && !error.fields.length ? error : null} />
        {candidate ? (
          <p><strong>Candidate:</strong> {candidate.name}</p>
        ) : (
          <Field label="Candidate" error={fe.candidateId}>
            {cand ? (
              <div className="picked">{cand.name} <span className="muted">{cand.email}</span> <button type="button" className="btn ghost small" onClick={() => setCand(null)}>Change</button></div>
            ) : (
              <>
                <input placeholder="Search name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
                {results.length ? (
                  <ul className="suggest">
                    {results.map((c) => <li key={c.candidateId}><button type="button" onClick={() => setCand(c)}>{c.name} <span className="muted">· {c.email} · {c.position}</span></button></li>)}
                  </ul>
                ) : null}
              </>
            )}
          </Field>
        )}
        <Field label="Interviewer" error={fe.interviewerId}>
          <select value={form.interviewerId} onChange={set('interviewerId')} required>
            <option value="">Select interviewer…</option>
            {(interviewers.data || []).map((u) => <option key={u.userId} value={u.userId}>{u.email}</option>)}
          </select>
        </Field>
        <div className="row">
          <Field label="Date" error={fe.scheduledDate}><input type="date" value={form.scheduledDate} min={today()} onChange={set('scheduledDate')} required /></Field>
          <Field label="Start time" error={fe.scheduledStartTime}><input type="time" value={form.scheduledStartTime} onChange={set('scheduledStartTime')} required /></Field>
          <Field label="Duration" error={fe.plannedDurationMin}>
            <select value={form.plannedDurationMin} onChange={set('plannedDurationMin')}>
              {DURATIONS.map((d) => <option key={d} value={d}>{d} minutes</option>)}
            </select>
          </Field>
        </div>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy || !cand}>{busy ? 'Saving…' : 'Schedule'}</button>
        </div>
      </form>
      {dialog}
    </Modal>
  );
}

function RescheduleDialog({ interview, onClose, onDone }) {
  const [form, setForm] = useState({ scheduledDate: interview.scheduledDate < today() ? today() : interview.scheduledDate, scheduledStartTime: interview.scheduledStartTime });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { submit, dialog } = useConflictSubmit();
  const fe = error?.fieldMap?.() || {};
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const r = await submit((ack) => api(`/interviews/${interview.interviewId}/schedule`, { method: 'PATCH', body: { ...form, acknowledgeConflict: ack, version: interview.version } }));
      if (r) onDone(r);
    } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Reschedule — ${interview.candidate.name}`} onClose={onClose}>
      <form onSubmit={save} className="form">
        <ErrorBox error={error && !error.fields.length ? error : null} />
        {interview.status === 'NO_SHOW' ? <div className="alert info">This interview is a No-Show. Rescheduling sets it back to Scheduled.</div> : null}
        <div className="row">
          <Field label="New date" error={fe.scheduledDate}><input type="date" min={today()} value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} required /></Field>
          <Field label="New start time" error={fe.scheduledStartTime}><input type="time" value={form.scheduledStartTime} onChange={(e) => setForm({ ...form, scheduledStartTime: e.target.value })} required /></Field>
        </div>
        <p className="muted small">Duration stays {interview.plannedDurationMin} minutes. The interviewer will be notified.</p>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Reschedule'}</button>
        </div>
      </form>
      {dialog}
    </Modal>
  );
}

function ReassignDialog({ interview, onClose, onDone }) {
  const interviewers = useInterviewers();
  const [interviewerId, setId] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const { submit, dialog } = useConflictSubmit();
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const r = await submit((ack) => api(`/interviews/${interview.interviewId}/interviewer`, { method: 'PATCH', body: { interviewerId, acknowledgeConflict: ack, version: interview.version } }));
      if (r) onDone(r);
    } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Change interviewer — ${interview.candidate.name}`} onClose={onClose}>
      <form onSubmit={save} className="form">
        <ErrorBox error={error} />
        <p>Current: <strong>{interview.interviewer.email}</strong></p>
        <Field label="New interviewer">
          <select value={interviewerId} onChange={(e) => setId(e.target.value)} required>
            <option value="">Select interviewer…</option>
            {(interviewers.data || []).filter((u) => u.userId !== interview.interviewer.userId).map((u) => <option key={u.userId} value={u.userId}>{u.email}</option>)}
          </select>
        </Field>
        <p className="muted small">Both interviewers will be notified.</p>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy || !interviewerId}>{busy ? 'Saving…' : 'Change interviewer'}</button>
        </div>
      </form>
      {dialog}
    </Modal>
  );
}

export function InterviewDetail({ interviewId, onClose }) {
  const d = useLoad(() => api(`/interviews/${interviewId}`), [interviewId]);
  const i = d.data;
  return (
    <Modal title="Interview details" onClose={onClose}>
      <ErrorBox error={d.error} />
      {i ? (
        <dl className="details">
          <dt>Candidate</dt><dd>{i.candidate.name}</dd>
          <dt>Interviewer</dt><dd>{i.interviewer.email}</dd>
          <dt>Scheduled by</dt><dd>{i.scheduledBy.email}</dd>
          <dt>When</dt><dd>{fmtDate(i.scheduledDate)} at {i.scheduledStartTime} · {i.plannedDurationMin} min</dd>
          <dt>Status</dt><dd><StatusBadge status={i.status} overtime={i.isOvertime} autoClosed={i.autoClosedFlag} /></dd>
          <dt>Actual start</dt><dd>{fmtTime(i.actualStartAt)}</dd>
          <dt>Planned end</dt><dd>{fmtTime(i.plannedEndAt)}</dd>
          <dt>Current end</dt><dd>{fmtTime(i.currentEndAt)}</dd>
          <dt>Actual end</dt><dd>{fmtTime(i.actualEndAt)}{i.autoClosedFlag ? ' (auto-closed at end of day)' : ''}</dd>
          <dt>Extensions</dt><dd>{i.extensions.length ? i.extensions.map((e) => `#${e.sequence}: +${e.minutes} min`).join(', ') : 'None'}</dd>
          <dt>Times rescheduled</dt><dd>{i.rescheduleCount}</dd>
        </dl>
      ) : null}
    </Modal>
  );
}

export default function Interviews() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ dateFrom: today(), dateTo: shiftDate(today(), 14), status: '', interviewerId: '' });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(params.get('new') ? { kind: 'new' } : null);
  const [flash, setFlash] = useState('');
  const interviewers = useInterviewers();
  const list = useLoad(() => api(`/interviews${qs({ ...filters, page, pageSize: 25 })}`), [filters, page], { pollMs: 30000 });

  const done = (msg) => () => { setDialog(null); setFlash(msg); list.reload(true); setTimeout(() => setFlash(''), 4000); };
  const f = (k) => (e) => { setPage(1); setFilters({ ...filters, [k]: e.target.value }); };

  return (
    <>
      <div className="page-head">
        <h1>Interviews</h1>
        <button className="btn primary" onClick={() => setDialog({ kind: 'new' })}>+ Schedule interview</button>
      </div>
      {flash ? <div className="alert success">{flash}</div> : null}
      <div className="card filters">
        <Field label="From"><input type="date" value={filters.dateFrom} onChange={f('dateFrom')} /></Field>
        <Field label="To"><input type="date" value={filters.dateTo} onChange={f('dateTo')} /></Field>
        <Field label="Status">
          <select value={filters.status} onChange={f('status')}>
            <option value="">All</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Interviewer">
          <select value={filters.interviewerId} onChange={f('interviewerId')}>
            <option value="">All</option>
            {(interviewers.data || []).map((u) => <option key={u.userId} value={u.userId}>{u.email}</option>)}
          </select>
        </Field>
      </div>
      <ErrorBox error={list.error} />
      <div className="card">
        <table className="table">
          <thead><tr><th>Date</th><th>Time</th><th>Candidate</th><th>Interviewer</th><th>Duration</th><th>Status</th><th>Scheduled by</th><th /></tr></thead>
          <tbody>
            {(list.data?.items || []).map((i) => (
              <tr key={i.interviewId}>
                <td>{fmtDate(i.scheduledDate)}</td>
                <td>{i.scheduledStartTime}</td>
                <td>{i.candidate.name ?? <span className="muted">Deleted</span>}</td>
                <td>{i.interviewer.email}</td>
                <td>{i.plannedDurationMin} min</td>
                <td><StatusBadge status={i.status} overtime={i.isOvertime} autoClosed={i.autoClosedFlag} /></td>
                <td className="muted">{i.scheduledBy.email}</td>
                <td className="row-actions">
                  <button className="btn ghost small" onClick={() => setDialog({ kind: 'detail', i })}>Details</button>
                  {['SCHEDULED', 'NO_SHOW'].includes(i.status) ? <button className="btn ghost small" onClick={() => setDialog({ kind: 'reschedule', i })}>Reschedule</button> : null}
                  {i.status === 'SCHEDULED' ? <button className="btn ghost small" onClick={() => setDialog({ kind: 'reassign', i })}>Change interviewer</button> : null}
                </td>
              </tr>
            ))}
            {list.data && !list.data.items.length ? <tr><td colSpan="8" className="empty">No interviews match these filters.</td></tr> : null}
          </tbody>
        </table>
        {list.data ? <Pager page={page} pageSize={25} total={list.data.total} onPage={setPage} /> : null}
      </div>

      {dialog?.kind === 'new' ? <ScheduleDialog onClose={() => setDialog(null)} onDone={done('Interview scheduled. The interviewer has been notified.')} /> : null}
      {dialog?.kind === 'reschedule' ? <RescheduleDialog interview={dialog.i} onClose={() => setDialog(null)} onDone={done('Interview rescheduled.')} /> : null}
      {dialog?.kind === 'reassign' ? <ReassignDialog interview={dialog.i} onClose={() => setDialog(null)} onDone={done('Interviewer changed.')} /> : null}
      {dialog?.kind === 'detail' ? <InterviewDetail interviewId={dialog.i.interviewId} onClose={() => setDialog(null)} /> : null}
    </>
  );
}
