import { createContext, useContext } from 'react';

export const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

// Home screen per role (OI-36 placeholder).
export const ROLE_HOME = { TA: '/ta/dashboard', RECEPTIONIST: '/reception', INTERVIEWER: '/interviewer' };
