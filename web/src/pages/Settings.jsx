import { api } from '../api.js';
import { useLoad, ErrorBox } from '../util.jsx';

const LABELS = {
  'interview.durationOptionsMin': ['Interview duration options', (v) => v.map((x) => `${x} min`).join(' / ')],
  'extension.optionsMin': ['Extension options', (v) => v.map((x) => `${x} min`).join(' / ')],
  'extension.maxCount': ['Maximum extensions per interview', (v) => String(v)],
  'alert.repeatIntervalMin': ['Repeat alert interval after 2nd extension', (v) => `${v} min`],
  'noShow.graceMin': ['No-Show after scheduled start', (v) => `${v} min`],
  'autoClose.endOfDayTime': ['End of day (auto-close)', (v) => v ?? 'Not set'],
};

// MOD-02: settings are read-only until editable values are decided (OI-2 / C-3).
export default function Settings() {
  const s = useLoad(() => api('/settings'), []);
  return (
    <>
      <div className="page-head"><h1>System settings</h1></div>
      <ErrorBox error={s.error} />
      <div className="card">
        <table className="table">
          <thead><tr><th>Setting</th><th>Value</th><th>Editable</th></tr></thead>
          <tbody>
            {(s.data?.items || []).map((i) => {
              const [label, fmt] = LABELS[i.key] || [i.key, (v) => JSON.stringify(v)];
              return <tr key={i.key}><td>{label}<div className="muted small">{i.key}</div></td><td>{fmt(i.value)}</td><td>{i.editable ? 'Yes' : 'No'}</td></tr>;
            })}
          </tbody>
        </table>
        <p className="muted small">These values are fixed by the approved requirements and cannot be changed yet.</p>
      </div>
    </>
  );
}
