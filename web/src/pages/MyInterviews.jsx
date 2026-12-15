import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLoad, ErrorBox, StatusBadge, fmtDate, fmtTime, today, shiftDate } from '../util.jsx';

const EXT_OPTIONS = [10, 15, 30];

function b64ToUint8(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Browser push opt-in (MOD-08 NOT-WF-01). Email is always sent regardless. */
function PushToggle() {
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const [state, setState] = useState(supported ? 'checking' : 'unsupported');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.register('/sw.js').then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === 'granted') {
        // Re-register so the server knows this browser belongs to the current interviewer.
        await api('/notifications/push-subscriptions', { method: 'POST', body: { endpointDetails: sub.toJSON() } }).catch(() => {});
        setState('on');
      } else setState(Notification.permission === 'denied' ? 'denied' : 'off');
    }).catch(() => setState('unsupported'));
  }, [supported]);

  const enable = async () => {
    setMsg('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('denied'); return; }
      const reg = await navigator.serviceWorker.ready;
      const { publicKey } = await api('/notifications/vapid-public-key');
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(publicKey) });
      const r = await api('/notifications/push-subscriptions', { method: 'POST', body: { endpointDetails: sub.toJSON() } });
      localStorage.setItem('pushSubscriptionId', r.subscriptionId);
      setState('on');
    } catch (e) { setMsg(e.message || 'Could not enable notifications'); }
  };

  const disable = async () => {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    const id = localStorage.getItem('pushSubscriptionId');
    if (id) await api(`/notifications/push-subscriptions/${id}`, { method: 'DELETE' }).catch(() => {});
    if (sub) await sub.unsubscribe();
    localStorage.removeItem('pushSubscriptionId');
    setState('off');
  };

  const text = {
    checking: 'Checking browser notifications…',
    unsupported: 'Browser notifications are not supported here — you will get alerts by email.',
    denied: 'Browser notifications are blocked — you will get alerts by email. Allow notifications in browser settings to enable them.',
    off: 'Browser notifications are off. Alerts still arrive by email.',
    on: 'Browser notifications are on for this browser.',
  }[state];

  return (
    <div className={`alert ${state === 'on' ? 'success' : 'info'} push-bar`}>
      <span>{text}</span>
      {state === 'off' ? <button className="btn primary small" onClick={enable}>Enable notifications</button> : null}
      {state === 'on' ? <button className="btn ghost small" onClick={disable}>Turn off</button> : null}
      {msg ? <span className="field-error"> {msg}</span> : null}
    </div>
  );
}

function useTick(ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), ms); return () => clearInterval(t); }, [ms]);
}

function Countdown({ endAt }) {
  useTick();
  const diff = Math.round((new Date(endAt).getTime() - Date.now()) / 1000);
  const abs = Math.abs(diff);
  const txt = `${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
  return diff >= 0 ? <span className="timer">{txt} remaining</span> : <span className="timer over">{txt} over time</span>;
}

function InterviewCard({ i, onChange }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState(null);
  const [extOpen, setExtOpen] = useState(false);

  const act = async (label, path, body) => {
    setBusy(label); setError(null);
    try { await api(path, { method: 'POST', body: body ?? {} }); setExtOpen(false); onChange(); }
    catch (e) { setError(e); onChange(); } finally { setBusy(''); }
  };

  return (
    <div className={`card iv-card ${i.isOvertime ? 'overtime' : ''}`}>
      <div className="iv-head">
        <div>
          <h3>{i.candidate.name ?? 'Candidate (deleted)'}</h3>
          <div className="muted">{i.candidate.position}</div>
        </div>
        <StatusBadge status={i.status} overtime={i.isOvertime} autoClosed={i.autoClosedFlag} />
      </div>
      <div className="iv-meta">
        <span>{fmtDate(i.scheduledDate)} · {i.scheduledStartTime} · {i.plannedDurationMin} min</span>
        {i.checkedInAt ? <span>Arrived {fmtTime(i.checkedInAt)}</span> : <span className="muted">Not checked in</span>}
      </div>
      {i.status === 'IN_PROGRESS' ? (
        <div className="iv-run">
          <div>Started {fmtTime(i.actualStartAt)} · Planned end {fmtTime(i.plannedEndAt)} · Current end <strong>{fmtTime(i.currentEndAt)}</strong></div>
          <Countdown endAt={i.currentEndAt} />
          <div className="muted">Extensions used: {i.extensionsUsed} of 2 · remaining {i.extensionsRemaining}</div>
        </div>
      ) : null}
      {['COMPLETED', 'AUTO_CLOSED'].includes(i.status) ? (
        <div className="muted">Ran {fmtTime(i.actualStartAt)} – {fmtTime(i.actualEndAt)}{i.extensionsUsed ? ` · ${i.extensionsUsed} extension(s)` : ''}{i.autoClosedFlag ? ' · auto-closed at end of day' : ''}</div>
      ) : null}
      <ErrorBox error={error} />
      <div className="actions left">
        {i.status === 'CHECKED_IN' ? <button className="btn primary" disabled={!!busy} onClick={() => act('start', `/interviews/${i.interviewId}/start`)}>{busy === 'start' ? 'Starting…' : 'Start interview'}</button> : null}
        {['SCHEDULED', 'NO_SHOW'].includes(i.status) ? <span className="muted small">Start is available once the candidate has checked in at reception.</span> : null}
        {i.status === 'IN_PROGRESS' ? (
          <>
            <button className="btn danger" disabled={!!busy} onClick={() => act('end', `/interviews/${i.interviewId}/end`)}>{busy === 'end' ? 'Ending…' : 'End interview'}</button>
            {i.extensionsRemaining > 0 ? (
              extOpen ? (
                <span className="ext-pick">
                  Extend by
                  {EXT_OPTIONS.map((m) => <button key={m} className="btn ghost" disabled={!!busy} onClick={() => act('ext', `/interviews/${i.interviewId}/extensions`, { minutes: m })}>+{m} min</button>)}
                  <button className="btn ghost small" onClick={() => setExtOpen(false)}>Cancel</button>
                </span>
              ) : <button className="btn" disabled={!!busy} onClick={() => setExtOpen(true)}>Extend…</button>
            ) : <span className="muted small">No extensions remaining.</span>}
          </>
        ) : null}
      </div>
    </div>
  );
}

export default function MyInterviews() {
  const [date, setDate] = useState(today());
  const list = useLoad(() => api(`/interviewer/interviews?date=${date}&pageSize=100`), [date], { pollMs: 15000 });
  const items = list.data?.items || [];
  const active = items.filter((i) => ['IN_PROGRESS', 'CHECKED_IN'].includes(i.status));
  const rest = items.filter((i) => !['IN_PROGRESS', 'CHECKED_IN'].includes(i.status));

  return (
    <>
      <div className="page-head">
        <h1>My interviews</h1>
        <div className="date-nav">
          <button className="btn ghost" onClick={() => setDate(shiftDate(date, -1))}>‹</button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button className="btn ghost" onClick={() => setDate(shiftDate(date, 1))}>›</button>
          {date !== today() ? <button className="btn ghost small" onClick={() => setDate(today())}>Today</button> : null}
        </div>
      </div>
      <PushToggle />
      <ErrorBox error={list.error} />
      {active.length ? <h2>Ready / in progress</h2> : null}
      {active.map((i) => <InterviewCard key={i.interviewId} i={i} onChange={() => list.reload(true)} />)}
      {rest.length ? <h2>{active.length ? 'Other interviews' : 'Interviews'}</h2> : null}
      {rest.map((i) => <InterviewCard key={i.interviewId} i={i} onChange={() => list.reload(true)} />)}
      {list.data && !items.length ? <div className="card empty">No interviews assigned to you on {fmtDate(date)}.</div> : null}
    </>
  );
}
