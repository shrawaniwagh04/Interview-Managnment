import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useLoad, ErrorBox, Modal, StatusBadge, fmtDate, fmtTime, today } from '../util.jsx';

/** Camera capture with file-upload fallback (FR-REC-3, EC-14). */
function PhotoCapture({ onPhoto }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [mode, setMode] = useState('camera');
  const [camError, setCamError] = useState('');

  useEffect(() => {
    if (mode !== 'camera') return undefined;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) { setCamError('Camera is not available in this browser.'); setMode('upload'); return undefined; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => { setCamError('Camera permission denied or no camera found. Upload a photo instead.'); setMode('upload'); });
    return () => { cancelled = true; streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  }, [mode]);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob((b) => b && onPhoto(new File([b], 'checkin.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9);
  };

  return (
    <div className="capture">
      {camError ? <div className="alert warn">{camError}</div> : null}
      {mode === 'camera' ? (
        <>
          <video ref={videoRef} autoPlay playsInline muted className="video" />
          <div className="actions">
            <button type="button" className="btn ghost" onClick={() => setMode('upload')}>Upload instead</button>
            <button type="button" className="btn primary" onClick={capture}>Take photo</button>
          </div>
        </>
      ) : (
        <div className="upload">
          <input type="file" accept="image/jpeg,image/png,image/webp" capture="user" onChange={(e) => e.target.files[0] && onPhoto(e.target.files[0])} />
          {!camError ? <button type="button" className="btn ghost small" onClick={() => setMode('camera')}>Use camera</button> : null}
        </div>
      )}
    </div>
  );
}

function CheckInDialog({ row, rounds, onClose, onDone }) {
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!photo) { setPreview(''); return undefined; }
    const u = URL.createObjectURL(photo);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);

  const submit = async () => {
    setBusy(true); setError(null);
    const fd = new FormData();
    fd.set('candidateId', row.candidate.candidateId);
    fd.set('photo', photo);
    try { onDone(await api('/reception/check-ins', { method: 'POST', form: fd })); }
    catch (e) { setError(e); } finally { setBusy(false); }
  };

  return (
    <Modal title={`Check in ${row.candidate.name}`} onClose={onClose}>
      <p className="muted">
        Rounds today: {rounds.map((r) => `${r.scheduledStartTime} with ${r.interviewer.email}`).join('; ')}.
        One check-in covers all of them. The check-in time is recorded automatically.
      </p>
      <ErrorBox error={error} />
      {preview ? (
        <div className="preview">
          <img src={preview} alt="Candidate check-in" />
          <div className="actions">
            <button className="btn ghost" onClick={() => setPhoto(null)} disabled={busy}>Retake</button>
            <button className="btn primary" onClick={submit} disabled={busy}>{busy ? 'Checking in…' : 'Confirm check-in'}</button>
          </div>
        </div>
      ) : (
        <>
          <PhotoCapture onPhoto={setPhoto} />
          <p className="muted small">A photo is required to complete check-in.</p>
        </>
      )}
    </Modal>
  );
}

function PhotoView({ checkInId, onClose }) {
  const d = useLoad(() => api(`/reception/check-ins/${checkInId}/photo`), [checkInId]);
  return (
    <Modal title="Check-in photo" onClose={onClose}>
      <ErrorBox error={d.error} />
      {d.data ? <img className="photo-full" src={d.data.url} alt="Candidate check-in" /> : null}
    </Modal>
  );
}

export default function Reception() {
  const list = useLoad(() => api('/reception/interviews'), [], { pollMs: 20000 });
  const [checkIn, setCheckIn] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [flash, setFlash] = useState('');
  const [filter, setFilter] = useState('');
  const items = list.data?.items || [];
  const shown = items.filter((r) => !filter || r.candidate.name?.toLowerCase().includes(filter.toLowerCase()));

  const done = (r) => {
    setCheckIn(null);
    setFlash(`Checked in at ${fmtTime(r.checkedInAt)}. ${r.affectedInterviews.length} interview(s) updated; interviewer(s) notified.`);
    list.reload(true);
    setTimeout(() => setFlash(''), 6000);
  };

  return (
    <>
      <div className="page-head">
        <h1>Today's interviews <span className="muted">· {fmtDate(today())}</span></h1>
        <input className="search" placeholder="Filter by candidate name" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      {flash ? <div className="alert success">{flash}</div> : null}
      <ErrorBox error={list.error} />
      <div className="card">
        <table className="table big">
          <thead><tr><th>Time</th><th>Candidate</th><th>Interviewer</th><th>Status</th><th /></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.interviewId}>
                <td><strong>{r.scheduledStartTime}</strong></td>
                <td>{r.candidate.name}</td>
                <td>{r.interviewer.email}</td>
                <td>
                  <StatusBadge status={r.status} />
                  {r.candidateCheckedInToday ? <div className="muted small">Arrived {fmtTime(r.checkedInAt)}</div> : null}
                </td>
                <td className="row-actions">
                  {r.checkInEligible ? <button className="btn primary" onClick={() => setCheckIn(r)}>Check in</button> : null}
                  {r.checkInId ? <button className="btn ghost small" onClick={() => setPhoto(r.checkInId)}>Photo</button> : null}
                </td>
              </tr>
            ))}
            {list.data && !shown.length ? <tr><td colSpan="5" className="empty">No interviews scheduled for today. Walk-in candidates must be scheduled by the TA Team first.</td></tr> : null}
          </tbody>
        </table>
      </div>
      {checkIn ? (
        <CheckInDialog
          row={checkIn}
          rounds={items.filter((r) => r.candidate.candidateId === checkIn.candidate.candidateId && ['SCHEDULED', 'NO_SHOW'].includes(r.status))}
          onClose={() => setCheckIn(null)}
          onDone={done}
        />
      ) : null}
      {photo ? <PhotoView checkInId={photo} onClose={() => setPhoto(null)} /> : null}
    </>
  );
}
