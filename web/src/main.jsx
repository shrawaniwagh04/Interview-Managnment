import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { api, setUnauthenticatedHandler } from './api.js';
import { AuthCtx, useAuth, ROLE_HOME } from './auth.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Interviews from './pages/Interviews.jsx';
import Candidates from './pages/Candidates.jsx';
import Users from './pages/Users.jsx';
import Settings from './pages/Settings.jsx';
import Analytics from './pages/Analytics.jsx';
import Reception from './pages/Reception.jsx';
import MyInterviews from './pages/MyInterviews.jsx';
import './styles.css';


const NAV = {
  TA: [['/ta/dashboard', 'Dashboard'], ['/ta/interviews', 'Interviews'], ['/ta/candidates', 'Candidates'], ['/ta/analytics', 'Analytics'], ['/ta/users', 'Users'], ['/ta/settings', 'Settings']],
  RECEPTIONIST: [['/reception', "Today's interviews"]],
  INTERVIEWER: [['/interviewer', 'My interviews']],
};
const ROLE_NAME = { TA: 'TA Team', INTERVIEWER: 'Interviewer', RECEPTIONIST: 'Receptionist' };

function Shell({ children }) {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">Interview Tracking</div>
        <nav>
          {NAV[user.role].map(([to, label]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'active' : '')}>{label}</NavLink>
          ))}
        </nav>
        <div className="who">
          <span>{user.email}</span>
          <span className="role-chip">{ROLE_NAME[user.role]}</span>
          <button className="btn ghost small" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}

function Guard({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return <Shell><div className="card"><h2>Not available</h2><p>You do not have access to this page.</p></div></Shell>;
  }
  return <Shell>{children}</Shell>;
}

function App() {
  const [user, setUser] = useState(undefined);
  const navigate = useNavigate();

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null));
    setUnauthenticatedHandler(() => { setUser(null); navigate('/login'); });
  }, [navigate]);

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    setUser(null);
    navigate('/login');
  };

  if (user === undefined) return <div className="center muted">Loading…</div>;

  return (
    <AuthCtx.Provider value={{ user, setUser, logout }}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to={ROLE_HOME[user.role]} replace /> : <Login />} />
        <Route path="/ta/dashboard" element={<Guard roles={['TA']}><Dashboard /></Guard>} />
        <Route path="/ta/interviews" element={<Guard roles={['TA']}><Interviews /></Guard>} />
        <Route path="/ta/candidates" element={<Guard roles={['TA']}><Candidates /></Guard>} />
        <Route path="/ta/analytics" element={<Guard roles={['TA']}><Analytics /></Guard>} />
        <Route path="/ta/users" element={<Guard roles={['TA']}><Users /></Guard>} />
        <Route path="/ta/settings" element={<Guard roles={['TA']}><Settings /></Guard>} />
        <Route path="/reception" element={<Guard roles={['RECEPTIONIST']}><Reception /></Guard>} />
        <Route path="/interviewer" element={<Guard roles={['INTERVIEWER']}><MyInterviews /></Guard>} />
        <Route path="*" element={<Navigate to={user ? ROLE_HOME[user.role] : '/login'} replace />} />
      </Routes>
    </AuthCtx.Provider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </StrictMode>,
);
