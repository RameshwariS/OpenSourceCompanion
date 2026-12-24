import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// For /login and /register: logged-in users go back to the page they came from, or to the dashboard.
// This also runs right after a login, so it is the only place that decides where to go next.
export default function GuestRoute() {
  const { user, isLoading } = useAuth();
  const { state } = useLocation();

  if (isLoading) return <p className="py-20 text-center text-slate-500">Loading…</p>;
  if (user) return <Navigate to={state?.from ?? '/dashboard'} replace />;

  return <Outlet />;
}