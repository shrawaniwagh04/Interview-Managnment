import { useState } from 'react';
import { api, qs } from '../api.js';
import { useLoad, ErrorBox, Field, fmtDate, today, shiftDate } from '../util.jsx';

const PRESETS = [['Last 7 days', 6], ['Last 30 days', 29], ['Last 90 days', 89]];

function Bars({ items, label, value }) {
  const max = Math.max(1, ...items.map(value));
  return (
    <div className="bars">
      {items.map((it, n) => (
        <div className="bar-row" key={n}>
          <span className="bar-label">{label(it)}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(value(it) / max) * 100}%` }} /></span>
          <span className="bar-value">{value(it)}</span>
        </div>
      ))}
      {!items.length ? <div className="empty">No data in this period.</div> : null}
    </div>
  );
}

const mins = (v) => (v === null || v === undefined ? 'No data' : `${v} min`);

// MOD-10: TA-only analytics; on-screen only, no export (FR-045).
export default function Analytics() {
  const [range, setRange] = useState({ from: shiftDate(today(), -29), to: today() });
  const [groupBy, setGroupBy] = useState('day');
  const scope = qs(range);
  const valid = range.from && range.to && range.from <= range.to;
  const summary = useLoad(() => (valid ? api(`/analytics/summary${scope}`) : null), [scope]);
  const tas = useLoad(() => (valid ? api(`/analytics/ta-statistics${scope}`) : null), [scope]);
  const trend = useLoad(() => (valid ? api(`/analytics/scheduled-trend${qs({ ...range, groupBy })}`) : null), [scope, groupBy]);
  const ot = useLoad(() => (valid ? api(`/analytics/overtime-extensions${scope}`) : null), [scope]);
  const wait = useLoad(() => (valid ? api(`/analytics/wait-time${scope}`) : null), [scope]);
  const s = summary.data;

  return (
    <>
      <div className="page-head"><h1>Analytics</h1></div>
      <div className="card filters">
        <Field label="From"><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
        <Field label="To"><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
        <div className="presets">
          {PRESETS.map(([l, d]) => <button key={l} className="btn ghost small" onClick={() => setRange({ from: shiftDate(today(), -d), to: today() })}>{l}</button>)}
        </div>
      </div>
      {!valid ? <div className="alert error">'To' must be on or after 'From'.</div> : null}
      <ErrorBox error={summary.error} />
      <p className="muted small">Interviews are counted by their interview date. Counts are by current status.</p>

      {s ? (
        <div className="stats">
          <div className="stat"><div className="stat-value">{s.interviewsScheduled}</div><div className="stat-label">Interviews scheduled</div></div>
          <div className="stat good"><div className="stat-value">{s.statusBreakdown.completed}</div><div className="stat-label">Completed</div></div>
          <div className="stat warn"><div className="stat-value">{s.statusBreakdown.noShow}</div><div className="stat-label">No-Show</div></div>
          <div className="stat warn"><div className="stat-value">{s.statusBreakdown.autoClosed}</div><div className="stat-label">Auto-closed</div></div>
          <div className="stat"><div className="stat-value">{s.statusBreakdown.reschedules}</div><div className="stat-label">Reschedules ({s.statusBreakdown.rescheduledInterviews} interviews)</div></div>
          <div className="stat"><div className="stat-value">{s.overtime.count}</div><div className="stat-label">Ran over time</div></div>
          <div className="stat"><div className="stat-value">{mins(s.waitTime.average)}</div><div className="stat-label">Avg. candidate wait</div></div>
        </div>
      ) : null}

      <div className="grid-2">
        <div className="card">
          <div className="page-head small">
            <h2>Interviews scheduled</h2>
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
              <option value="day">By day</option><option value="week">By week</option><option value="month">By month</option>
            </select>
          </div>
          <ErrorBox error={trend.error} />
          <Bars items={trend.data?.items || []} label={(i) => (groupBy === 'month' ? i.periodStart.slice(0, 7) : fmtDate(i.periodStart))} value={(i) => i.count} />
        </div>

        <div className="card">
          <h2>Overtime &amp; extensions</h2>
          <ErrorBox error={ot.error} />
          {ot.data ? (
            <>
              <p>{ot.data.overtimeCount} of {ot.data.startedInterviews} started interviews ran past their planned end
                {ot.data.autoClosedOvertimeCount ? ` (+${ot.data.autoClosedOvertimeCount} auto-closed)` : ''}.</p>
              <p className="muted small">Overtime minutes — average {mins(ot.data.overtimeMinutes.average)}, median {mins(ot.data.overtimeMinutes.median)}, max {mins(ot.data.overtimeMinutes.max)}. Total extension time {ot.data.extensionMinutesTotal} min.</p>
              <Bars items={[0, 1, 2].map((k) => ({ k, n: ot.data.extensionDistribution[k] }))} label={(i) => `${i.k} extension${i.k === 1 ? '' : 's'}`} value={(i) => i.n} />
            </>
          ) : null}
        </div>

        <div className="card">
          <h2>Candidate wait time</h2>
          <p className="muted small">From check-in to interview start.</p>
          <ErrorBox error={wait.error} />
          {wait.data ? (
            <div className="stats inline">
              <div className="stat"><div className="stat-value">{mins(wait.data.minutes.average)}</div><div className="stat-label">Average</div></div>
              <div className="stat"><div className="stat-value">{mins(wait.data.minutes.median)}</div><div className="stat-label">Median</div></div>
              <div className="stat"><div className="stat-value">{mins(wait.data.minutes.max)}</div><div className="stat-label">Longest</div></div>
              <div className="stat"><div className="stat-value">{wait.data.measuredInterviews}</div><div className="stat-label">Interviews measured</div></div>
            </div>
          ) : null}
        </div>

        <div className="card">
          <h2>TA-wise statistics</h2>
          <ErrorBox error={tas.error} />
          <table className="table compact">
            <thead><tr><th>TA</th><th>Scheduled</th><th>Completed</th><th>No-Show</th><th>Auto-closed</th><th>Reschedules</th></tr></thead>
            <tbody>
              {(tas.data?.items || []).map((t) => (
                <tr key={t.taUserId}>
                  <td>{t.taEmail}</td><td>{t.interviewsScheduled}</td><td>{t.statusBreakdown.completed}</td>
                  <td>{t.statusBreakdown.noShow}</td><td>{t.statusBreakdown.autoClosed}</td><td>{t.statusBreakdown.reschedules}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
