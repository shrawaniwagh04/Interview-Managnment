import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useLoad, ErrorBox, StatusBadge, fmtDate, fmtTime } from '../util.jsx';

function Stat({ label, value, tone }) {
  return <div className={`stat ${tone || ''}`}><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div>;
}

function MiniTable({ rows, cols, empty }) {
  return (
    <table className="table compact">
      <tbody>
        {rows.map((r) => <tr key={r.interviewId}>{cols.map((c, n) => <td key={n}>{c(r)}</td>)}</tr>)}
        {!rows.length ? <tr><td className="empty">{empty}</td></tr> : null}
      </tbody>
    </table>
  );
}

// MOD-10 dashboard (widgets: OI-14 placeholder). Refreshes every 30 s (OI-66 placeholder).
export default function Dashboard() {
  const d = useLoad(() => api('/dashboard'), [], { pollMs: 30000 });
  const x = d.data;
  return (
    <>
      <div className="page-head">
        <h1>Dashboard {x ? <span className="muted">· {fmtDate(x.date)}</span> : null}</h1>
        <Link className="btn primary" to="/ta/interviews?new=1">+ Schedule interview</Link>
      </div>
      <ErrorBox error={d.error} />
      {x ? (
        <>
          <div className="stats">
            <Stat label="Interviews today" value={x.today.total} />
            <Stat label="Scheduled" value={x.today.byStatus.scheduled} />
            <Stat label="Checked-in" value={x.today.byStatus.checkedIn} />
            <Stat label="In progress" value={x.today.byStatus.inProgress} />
            <Stat label="Completed" value={x.today.byStatus.completed} tone="good" />
            <Stat label="No-Show" value={x.today.byStatus.noShow} tone="warn" />
            <Stat label="Auto-closed" value={x.today.byStatus.autoClosed} tone="warn" />
          </div>
          <div className="grid-2">
            <div className="card">
              <h2>Running over time {x.overtimeNow.length ? <span className="badge s-NO_SHOW">{x.overtimeNow.length}</span> : null}</h2>
              <MiniTable rows={x.overtimeNow} empty="No interview is over time."
                cols={[(r) => r.candidate.name, (r) => r.interviewer.email, (r) => `ended ${fmtTime(r.currentEndAt)}`, (r) => `${r.extensionsUsed}/2 ext.`]} />
            </div>
            <div className="card">
              <h2>In progress</h2>
              <MiniTable rows={x.inProgress} empty="Nothing in progress."
                cols={[(r) => r.candidate.name, (r) => r.interviewer.email, (r) => `until ${fmtTime(r.currentEndAt)}`, (r) => <StatusBadge status={r.status} overtime={r.isOvertime} />]} />
            </div>
            <div className="card">
              <h2>Candidates waiting</h2>
              <MiniTable rows={x.waitingCandidates} empty="No checked-in candidates waiting."
                cols={[(r) => r.scheduledStartTime, (r) => r.candidate.name, (r) => r.interviewer.email]} />
            </div>
            <div className="card">
              <h2>Up next</h2>
              <MiniTable rows={x.upcoming} empty="No upcoming interviews."
                cols={[(r) => `${fmtDate(r.scheduledDate)} ${r.scheduledStartTime}`, (r) => r.candidate.name, (r) => r.interviewer.email]} />
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
